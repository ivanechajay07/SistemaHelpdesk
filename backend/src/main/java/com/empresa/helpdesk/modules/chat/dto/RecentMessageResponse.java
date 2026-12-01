package com.empresa.helpdesk.modules.chat.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/** Mensaje reciente para el panel de chat del encabezado. */
@Data
@Builder
public class RecentMessageResponse {
    private Long mensajeId;
    private Long ticketId;
    private String ticketCodigo;
    private String ticketTitulo;
    private Long remitenteId;
    private String remitenteNombre;
    private String contenido;
    private LocalDateTime fechaEnvio;
    private String adjuntoUrl;
}
