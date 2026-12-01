package com.empresa.helpdesk.modules.acta.service;

import com.empresa.helpdesk.modules.acta.dto.ActaFirmaRequest;
import com.empresa.helpdesk.modules.acta.dto.ActaRequest;
import com.empresa.helpdesk.modules.acta.dto.ActaResponse;
import com.empresa.helpdesk.modules.acta.entity.ActaConformidad;
import com.empresa.helpdesk.modules.acta.enums.ActaEstado;
import com.empresa.helpdesk.modules.acta.repository.ActaConformidadRepository;
import com.empresa.helpdesk.modules.notification.service.EmailService;
import com.empresa.helpdesk.modules.notification.service.NotificationPublisher;
import com.empresa.helpdesk.modules.ticket.entity.Ticket;
import com.empresa.helpdesk.modules.ticket.enums.TicketStatus;
import com.empresa.helpdesk.modules.ticket.repository.TicketRepository;
import com.empresa.helpdesk.modules.user.entity.User;
import com.empresa.helpdesk.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ActaService {

    private final ActaConformidadRepository actaRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final com.empresa.helpdesk.security.upload.FileValidationService fileValidationService;
    private final NotificationPublisher notificationPublisher;
    private final EmailService emailService;

    private static final long MAX_FOTO_BYTES = 4_000_000L;
    private static final long MAX_FIRMA_BYTES = 1_500_000L;

    @Transactional(readOnly = true)
    public Optional<ActaResponse> getActaByTicket(Long ticketId) {
        Ticket ticket = loadTicket(ticketId);
        validateAccess(ticket);
        return actaRepository.findByTicketId(ticketId).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<ActaResponse> getAllActas() {
        User currentUser = getCurrentUser();
        return actaRepository.findAllWithTicket().stream()
                .filter(acta -> canView(currentUser, acta.getTicket()))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ActaResponse createActa(Long ticketId, ActaRequest request) {
        Ticket ticket = loadTicket(ticketId);
        validateAccess(ticket);

        if (ticket.getEstado() != TicketStatus.RESUELTO && ticket.getEstado() != TicketStatus.CERRADO) {
            throw new RuntimeException(
                    "El acta de conformidad solo puede generarse cuando el ticket está Resuelto o Cerrado");
        }

        User currentUser = getCurrentUser();

        // Solo el técnico asignado o un administrador pueden registrar el acta.
        // El solicitante no puede firmar en nombre del técnico (falsificación).
        boolean isTecnicoAsignado = ticket.getTecnico() != null
                && ticket.getTecnico().getId().equals(currentUser.getId());
        if (!isAdmin(currentUser) && !isTecnicoAsignado) {
            throw new RuntimeException(
                    "Solo el técnico asignado o un administrador pueden registrar el acta de conformidad");
        }

        Optional<ActaConformidad> existente = actaRepository.findByTicketId(ticketId);
        if (existente.isPresent() && existente.get().getEstadoActa() == ActaEstado.COMPLETADA) {
            throw new RuntimeException("El acta ya fue firmada por el solicitante y no se puede modificar");
        }

        // Firmas y foto se envían como data URL: se valida que sean imágenes
        // reales (magic bytes/dimensiones) y se normalizan antes de guardar.
        String foto = (request.getFotoData() != null && !request.getFotoData().isBlank())
                ? fileValidationService.validarImagenDataUrl(request.getFotoData(), MAX_FOTO_BYTES).dataUrl()
                : null;
        String firmaTecnico = fileValidationService
                .validarImagenDataUrl(request.getFirmaTecnico(), MAX_FIRMA_BYTES).dataUrl();

        ActaConformidad acta = existente.orElseGet(() -> ActaConformidad.builder()
                .ticket(ticket)
                .creadoPor(currentUser)
                .build());

        acta.setFecha(request.getFecha() != null ? request.getFecha() : LocalDate.now());
        acta.setTrabajosRealizados(request.getTrabajosRealizados().trim());
        acta.setObservaciones(trimOrNull(request.getObservaciones()));
        acta.setFotoData(foto);
        acta.setFirmaTecnico(firmaTecnico);
        // El solicitante firma después, desde su propia sesión.
        acta.setFirmaSolicitante(null);
        acta.setEstadoActa(ActaEstado.PENDIENTE_FIRMA);

        acta = actaRepository.save(acta);

        notificationPublisher.notificarTicket(
                ticket.getSolicitante().getUsername(),
                "ACTA_PENDIENTE",
                "Acta pendiente de tu firma",
                "El técnico guardó el acta de " + ticket.getCodigo()
                        + ". Revisa la evidencia y firma para dar conformidad.",
                ticketId);

        // Correo al solicitante (también sirve si está desconectado).
        // Se precargan campos lazy antes del envío asíncrono.
        ticket.getSolicitante().getNombre();
        ticket.getTitulo();
        emailService.sendActaPendienteEmail(
                ticket.getSolicitante().getEmail(),
                ticket,
                currentUser.getNombre() + " " + currentUser.getApellidos());

        return mapToResponse(acta);
    }

    /** El solicitante firma el acta; recién aquí queda completada. */
    @Transactional
    public ActaResponse firmarActa(Long ticketId, ActaFirmaRequest request) {
        Ticket ticket = loadTicket(ticketId);
        User currentUser = getCurrentUser();

        if (!ticket.getSolicitante().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Solo el solicitante del ticket puede firmar el acta");
        }

        ActaConformidad acta = actaRepository.findByTicketId(ticketId)
                .orElseThrow(() -> new RuntimeException("El acta aún no está disponible para firmar"));

        if (acta.getEstadoActa() == ActaEstado.COMPLETADA) {
            throw new RuntimeException("El acta ya fue firmada");
        }

        String firma = fileValidationService
                .validarImagenDataUrl(request.getFirmaSolicitante(), MAX_FIRMA_BYTES).dataUrl();

        acta.setFirmaSolicitante(firma);
        acta.setEstadoActa(ActaEstado.COMPLETADA);
        acta = actaRepository.save(acta);

        if (ticket.getTecnico() != null) {
            notificationPublisher.notificarTicket(
                    ticket.getTecnico().getUsername(),
                    "ACTA_FIRMADA",
                    "Acta firmada por el cliente",
                    "El solicitante firmó el acta de " + ticket.getCodigo()
                            + ". Ya puedes descargar el PDF.",
                    ticketId);
        }

        return mapToResponse(acta);
    }

    private Ticket loadTicket(Long ticketId) {
        return ticketRepository.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket no encontrado"));
    }

    private void validateAccess(Ticket ticket) {
        User currentUser = getCurrentUser();
        if (!canView(currentUser, ticket)) {
            throw new RuntimeException("No tienes acceso al acta de este ticket");
        }
    }

    private boolean canView(User currentUser, Ticket ticket) {
        if (isAdmin(currentUser)) {
            return true;
        }
        boolean isSolicitante = ticket.getSolicitante().getId().equals(currentUser.getId());
        boolean isTecnico = ticket.getTecnico() != null && ticket.getTecnico().getId().equals(currentUser.getId());
        return isSolicitante || isTecnico;
    }

    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsernameOrEmail(username, username)
                .orElseThrow(() -> new RuntimeException("Usuario autenticado no encontrado"));
    }

    private boolean isAdmin(User user) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals("ADMIN"));
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ActaResponse mapToResponse(ActaConformidad acta) {
        Ticket ticket = acta.getTicket();
        return ActaResponse.builder()
                .id(acta.getId())
                .ticketId(ticket.getId())
                .codigo(ticket.getCodigo())
                .titulo(ticket.getTitulo())
                .estado(ticket.getEstado() != null ? ticket.getEstado().name() : null)
                .prioridad(ticket.getPrioridad() != null ? ticket.getPrioridad().name() : null)
                .fecha(acta.getFecha())
                .trabajosRealizados(acta.getTrabajosRealizados())
                .observaciones(acta.getObservaciones())
                .fotoData(acta.getFotoData())
                .firmaSolicitante(acta.getFirmaSolicitante())
                .firmaTecnico(acta.getFirmaTecnico())
                .solicitanteNombre(ticket.getSolicitante().getNombre() + " " + ticket.getSolicitante().getApellidos())
                .tecnicoNombre(ticket.getTecnico() != null
                        ? ticket.getTecnico().getNombre() + " " + ticket.getTecnico().getApellidos()
                        : "Sin asignar")
                .creadoPorNombre(acta.getCreadoPor().getNombre() + " " + acta.getCreadoPor().getApellidos())
                .fechaCreacion(acta.getFechaCreacion())
                .estadoActa(acta.getEstadoActa() != null ? acta.getEstadoActa().name() : null)
                .build();
    }
}