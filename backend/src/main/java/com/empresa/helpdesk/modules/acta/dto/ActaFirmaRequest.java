package com.empresa.helpdesk.modules.acta.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** Firma del solicitante para completar el acta de conformidad. */
@Data
public class ActaFirmaRequest {

    @NotBlank(message = "La firma del solicitante es obligatoria")
    @Size(max = 2_000_000, message = "La firma del solicitante es demasiado grande")
    private String firmaSolicitante;
}
