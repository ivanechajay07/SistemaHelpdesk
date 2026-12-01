-- La foto del acta y las firmas superan los 64 KB de TEXT: se usa LONGTEXT.
-- El entity las mapea como LONGVARCHAR, que en PostgreSQL sigue siendo text.
ALTER TABLE `actas_conformidad`
    MODIFY COLUMN `foto_data` LONGTEXT NULL,
    MODIFY COLUMN `firma_solicitante` LONGTEXT NULL,
    MODIFY COLUMN `firma_tecnico` LONGTEXT NOT NULL;
