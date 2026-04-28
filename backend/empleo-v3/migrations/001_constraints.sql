ALTER TABLE trabajos_efrael
    ALTER COLUMN url SET NOT NULL,
    ALTER COLUMN titulo SET NOT NULL;

ALTER TABLE trabajos_efrael
    ADD CONSTRAINT trabajos_efrael_url_unique UNIQUE (url);

ALTER TABLE trabajos_efrael
    ADD CONSTRAINT url_no_vacia CHECK (url <> '' AND url <> 'undefined');

ALTER TABLE trabajos_efrael
    ADD CONSTRAINT titulo_no_vacio CHECK (titulo <> '' AND titulo <> 'undefined');

ALTER TABLE detalles_trabajos
    ADD CONSTRAINT detalles_trabajos_trabajo_id_unique UNIQUE (trabajo_id);

CREATE INDEX IF NOT EXISTS idx_trabajos_efrael_estado ON trabajos_efrael (estado) WHERE estado = true;
CREATE INDEX IF NOT EXISTS idx_detalles_trabajos_trabajo_id ON detalles_trabajos (trabajo_id);
