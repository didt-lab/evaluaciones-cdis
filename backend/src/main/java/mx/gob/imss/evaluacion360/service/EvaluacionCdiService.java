package mx.gob.imss.evaluacion360.service;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class EvaluacionCdiService {

    private final JdbcTemplate jdbcTemplate;
    private final JdbcTemplate sgtbddsJdbcTemplate;

    public EvaluacionCdiService(
            @Qualifier("jdbcTemplate") JdbcTemplate jdbcTemplate,
            @Qualifier("sgtbddsJdbcTemplate") JdbcTemplate sgtbddsJdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.sgtbddsJdbcTemplate = sgtbddsJdbcTemplate;
    }

    public List<Map<String, Object>> getCatEvaluados() {
        String sql = "SELECT * FROM evaluaciones_cdi.cat_evaluados ORDER BY 1";
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getEscolaridadCdis() {
        String sql = """
            SELECT trim(regexp_replace(replace(replace(replace(max(med.ooad_desc),'ESTATAL',''),'REGIONAL',''),'OOAD',''), '\\s*\\d+\\s*', ' ', 'g')) AS des_ooad,
                   max(ea.matricula) AS matricula,
                   max(UPPER(med.nombre)) AS nombre,
                   max(CASE WHEN tipo IN ('Licenciatura','Ingenieria') THEN ea.nombre_programa ELSE '' END) AS des_licenciatura,
                   max(CASE WHEN tipo IN ('Licenciatura','Ingenieria') THEN ea.numero_cedula  ELSE '' END) AS cedula_licenciatura,
                   max(CASE WHEN tipo = 'Maestría' THEN ea.nombre_programa ELSE '' END) AS des_programa_maestria,
                   max(CASE WHEN tipo = 'Maestría' THEN ea.numero_cedula  ELSE '' END) AS cedula_maestria,
                   max(CASE WHEN tipo = 'Doctorado' THEN ea.nombre_programa ELSE '' END) AS des_programa_doctorado,
                   max(CASE WHEN tipo = 'Doctorado' THEN ea.numero_cedula  ELSE '' END) AS cedula_doctorado,
                   count(1) AS tot_movimientos
              FROM core.sgtp_dependientes_empleado de
             INNER JOIN core.sgtp_escolaridad_adicional ea ON de.matricula = ea.matricula
             INNER JOIN analytics.mv_empleados_dimensional med ON med.matricula = de.matricula
             GROUP BY ea.matricula
             ORDER BY max(UPPER(med.nombre))
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getSueldosCdis() {
        String sql = """
            SELECT ev.nombre,
                   ev.matricula,
                   ts.desc_ooad,
                   ts.tipo_ooad,
                   ev.titular_encargado,
                   ts.desc_puesto,
                   ts.nivel_actual,
                   ts.total_percepciones_mayo_bruto,
                   ts.nuevo_nivel,
                   ts.nuevo_sueldo_bruto_mens,
                   cast(ts.nuevo_sueldo_bruto_mens as float) - cast(ts.total_percepciones_mayo_bruto as float) as diferencia,
                   (cast(ts.diferencia as float) / NULLIF(cast(ts.total_percepciones_mayo_bruto as float), 0)) * 100 as pct_incremento
              FROM evaluaciones_cdi.cat_tabuladores_sueldo ts
             INNER JOIN evaluaciones_cdi.cat_evaluados ev ON ts.matricula = ev.matricula
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getTrayectoriaCdis() {
        String sql = """
            SELECT t.cve_matricula AS matricula,
                   UPPER(t.nom_empleado) AS nombre,
                   trim(regexp_replace(replace(replace(replace(med.ooad_desc,'ESTATAL',''),'REGIONAL',''),'OOAD',''), '\\s*\\d+\\s*', ' ', 'g')) AS des_ooad,
                   t.des_puesto_anterior,
                   t.des_puesto_nuevo,
                   t.des_departamento_anterior,
                   t.des_departamento_nuevo,
                   t.fec_mov_anterior,
                   t.fec_movimiento,
                   t.des_tipo_movimiento,
                   t.des_categoria_trayectoria,
                   t.num_movimiento,
                   t.num_dias_desde_anterior,
                   t.num_anios_desde_anterior,
                   t.antiguedad
              FROM evaluaciones_cdi.dim_trayectoria t
             INNER JOIN analytics.mv_empleados_dimensional med ON med.matricula = t.cve_matricula
             ORDER BY UPPER(t.nom_empleado), t.num_movimiento
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public Map<String, Object> getFotosBatch(List<String> matriculas) {
        if (matriculas == null || matriculas.isEmpty()) {
            return Collections.emptyMap();
        }
        String placeholders = String.join(",", Collections.nCopies(matriculas.size(), "?"));
        String sql = "SELECT matricula, foto FROM core.fotos WHERE matricula IN (" + placeholders + ") AND foto IS NOT NULL AND foto <> ''";
        try {
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql, matriculas.toArray());
            Map<String, Object> result = new HashMap<>();
            for (Map<String, Object> row : rows) {
                Object mat = row.get("matricula");
                Object foto = row.get("foto");
                if (mat != null && foto != null) {
                    String fotoStr = foto.toString();
                    if (fotoStr.startsWith("data:image/jpeg;base64,")) {
                        fotoStr = fotoStr.substring("data:image/jpeg;base64,".length());
                    }
                    result.put(mat.toString().trim(), fotoStr);
                }
            }
            return result;
        } catch (Exception e) {
            System.err.println("Error al obtener fotos: " + e.getMessage());
            return Collections.emptyMap();
        }
    }
}
