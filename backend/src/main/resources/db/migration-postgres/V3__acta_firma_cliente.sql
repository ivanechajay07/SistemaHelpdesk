-- Acta en dos fases: el técnico guarda y el solicitante firma después.
ALTER TABLE actas_conformidad ALTER COLUMN firma_solicitante DROP NOT NULL;
ALTER TABLE actas_conformidad
    ADD COLUMN IF NOT EXISTS estado_acta VARCHAR(30) NOT NULL DEFAULT 'COMPLETADA';
