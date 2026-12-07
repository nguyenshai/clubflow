ALTER TABLE departments ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE positions ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

CREATE SEQUENCE campaign_draft_id_seq OWNED BY campaigns.id;
CREATE SEQUENCE department_draft_id_seq OWNED BY departments.id;
CREATE SEQUENCE position_draft_id_seq OWNED BY positions.id;
