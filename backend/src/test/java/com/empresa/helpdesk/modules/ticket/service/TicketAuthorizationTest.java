package com.empresa.helpdesk.modules.ticket.service;

import com.empresa.helpdesk.modules.audit.service.AuditService;
import com.empresa.helpdesk.modules.chat.repository.MessageRepository;
import com.empresa.helpdesk.modules.notification.service.EmailService;
import com.empresa.helpdesk.modules.notification.service.NotificationPublisher;
import com.empresa.helpdesk.modules.settings.service.AutoAssignmentService;
import com.empresa.helpdesk.modules.settings.service.AutomationSettingsService;
import com.empresa.helpdesk.modules.ticket.dto.TicketCreateRequest;
import com.empresa.helpdesk.modules.ticket.dto.TicketResolveRequest;
import com.empresa.helpdesk.modules.ticket.dto.TicketUpdateRequest;
import com.empresa.helpdesk.modules.ticket.entity.Ticket;
import com.empresa.helpdesk.modules.ticket.repository.SubcategoryRepository;
import com.empresa.helpdesk.modules.ticket.repository.TicketHistoryRepository;
import com.empresa.helpdesk.modules.ticket.repository.TicketRatingRepository;
import com.empresa.helpdesk.modules.ticket.repository.TicketRepository;
import com.empresa.helpdesk.modules.user.entity.Permission;
import com.empresa.helpdesk.modules.user.entity.Role;
import com.empresa.helpdesk.modules.user.entity.User;
import com.empresa.helpdesk.modules.user.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Pruebas de autorización e IDOR en tickets.
 * Verifican que un usuario autenticado con rol Técnico no pueda crear tickets,
 * leer tickets ajenos, editarlos sin ser propietario ni resolverlos sin asignación.
 */
@ExtendWith(MockitoExtension.class)
class TicketAuthorizationTest {

    @Mock private TicketRepository ticketRepository;
    @Mock private TicketHistoryRepository ticketHistoryRepository;
    @Mock private SubcategoryRepository subcategoryRepository;
    @Mock private UserRepository userRepository;
    @Mock private EmailService emailService;
    @Mock private NotificationPublisher notificationPublisher;
    @Mock private AutoAssignmentService autoAssignmentService;
    @Mock private AutomationSettingsService automationSettings;
    @Mock private MessageRepository messageRepository;
    @Mock private SlaService slaService;
    @Mock private TicketRatingRepository ticketRatingRepository;
    @Mock private AuditService auditService;

    @InjectMocks
    private TicketService ticketService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void unTecnicoNoPuedeCrearTickets() {
        authenticate(user(15L, "Puchuri", "TECNICO"));

        assertThrows(AccessDeniedException.class,
                () -> ticketService.createTicket(new TicketCreateRequest()));
        verifyNoInteractions(subcategoryRepository);
    }

    @Test
    void unTecnicoNoPuedeLeerUnTicketAjeno() {
        User tecnico = user(15L, "Puchuri", "TECNICO");
        authenticate(tecnico);

        Ticket ticket = ticketAjeno(tecnico.getId() + 1);
        when(ticketRepository.findById(10L)).thenReturn(Optional.of(ticket));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> ticketService.getTicketById(10L));
        assertTrue(error.getMessage().contains("No tienes acceso"));
    }

    @Test
    void elSolicitanteNoPuedeAbrirSuTicketSinTecnicoAsignado() {
        User cliente = user(17L, "Ivan", "CLIENTE");
        authenticate(cliente);

        Ticket ticket = mock(Ticket.class);
        when(ticket.getSolicitante()).thenReturn(cliente);
        when(ticket.getTecnico()).thenReturn(null);
        when(ticketRepository.findById(11L)).thenReturn(Optional.of(ticket));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> ticketService.getTicketById(11L));
        assertTrue(error.getMessage().contains("aún no tiene un técnico asignado"));
    }

    @Test
    void unUsuarioConPermisoDeEdicionNoPuedeEditarUnTicketAjeno() {
        User editor = user(20L, "editor", "TECNICO", "TICKET_EDIT");
        authenticate(editor);

        Ticket ticket = ticketAjeno(editor.getId() + 1);
        when(ticketRepository.findById(12L)).thenReturn(Optional.of(ticket));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> ticketService.updateTicket(12L, new TicketUpdateRequest()));
        assertTrue(error.getMessage().contains("Solo puedes editar los tickets"));
    }

    @Test
    void unTecnicoNoAsignadoNoPuedeResolverElTicket() {
        User tecnico = user(15L, "Puchuri", "TECNICO");
        authenticate(tecnico);

        Ticket ticket = mock(Ticket.class);
        when(ticket.getTecnico()).thenReturn(user(99L, "otroTecnico", "TECNICO"));
        when(ticketRepository.findById(13L)).thenReturn(Optional.of(ticket));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> ticketService.resolveTicket(13L, new TicketResolveRequest()));
        assertEquals("Solo el técnico asignado puede resolver este ticket", error.getMessage());
    }

    private void authenticate(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user.getUsername(), null, Set.of()));
        when(userRepository.findByUsernameOrEmail(user.getUsername(), user.getUsername()))
                .thenReturn(Optional.of(user));
    }

    private User user(Long id, String username, String roleName, String... permissions) {
        Set<Permission> permisos = new HashSet<>();
        for (String permission : permissions) {
            permisos.add(Permission.builder().name(permission).build());
        }
        Role role = Role.builder().name(roleName).permissions(permisos).build();
        return User.builder()
                .id(id)
                .username(username)
                .roles(new HashSet<>(Set.of(role)))
                .build();
    }

    private Ticket ticketAjeno(Long otroTecnicoId) {
        Ticket ticket = mock(Ticket.class);
        when(ticket.getSolicitante()).thenReturn(user(17L, "Ivan", "CLIENTE"));
        when(ticket.getTecnico()).thenReturn(user(otroTecnicoId, "otroTecnico", "TECNICO"));
        return ticket;
    }
}
