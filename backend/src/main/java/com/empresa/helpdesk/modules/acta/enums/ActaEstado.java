package com.empresa.helpdesk.modules.acta.enums;

/**
 * Estado de firma del acta de conformidad.
 *
 * <p>El técnico guarda el acta y queda pendiente; el solicitante la firma y
 * recién entonces se considera completada.</p>
 */
public enum ActaEstado {
    PENDIENTE_FIRMA,
    COMPLETADA
}
