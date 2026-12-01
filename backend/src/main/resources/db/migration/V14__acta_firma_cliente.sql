-- Acta en dos fases: el técnico guarda y el solicitante firma después.
ALTER TABLE `actas_conformidad`
    MODIFY COLUMN `firma_solicitante` TEXT NULL,
    ADD COLUMN `estado_acta` VARCHAR(30) NOT NULL DEFAULT 'COMPLETADA';

-- Las actas existentes ya tenían ambas firmas: quedan como COMPLETADA.
