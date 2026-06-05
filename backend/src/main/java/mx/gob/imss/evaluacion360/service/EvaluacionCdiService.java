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
                   t.antiguedad,
                   t.anios_trayectoria,
                   t.antiguedad_imss,
                   t.total_anios_experiencia
              FROM evaluaciones_cdi.mv_dim_trayectoria t
             INNER JOIN analytics.mv_empleados_dimensional med ON med.matricula = t.cve_matricula
             ORDER BY UPPER(t.nom_empleado), t.num_movimiento
            """;
        return jdbcTemplate.queryForList(sql);
    }


    public List<Map<String, Object>> getEvaluacionesResumen() {
        String sql = """
            WITH score_final AS (
                SELECT x.matricula_evaluado,
                       ROUND(SUM(x.score_tipo * x.te_peso)::numeric, 2) AS score_promedio
                  FROM (
                      SELECT e.matricula_evaluado,
                             te.peso                  AS te_peso,
                             AVG(v.peso)              AS score_tipo
                        FROM evaluaciones_cdi.evaluaciones e
                        JOIN evaluaciones_cdi.cat_tipo_evaluador te
                          ON e.id_tipo_evaluador = te.id_tipo_evaluador
                        JOIN evaluaciones_cdi.detalle_evaluacion de
                          ON e.id_evaluacion = de.id_evaluacion
                        JOIN evaluaciones_cdi.cat_valoracion v
                          ON de.id_valoracion = v.id_valoracion
                        JOIN evaluaciones_cdi.cat_periodo cp
                          ON cp.id_periodo = e.id_periodo
                       WHERE cp.activo = true
                       GROUP BY e.matricula_evaluado, te.id_tipo_evaluador, te.peso
                  ) x
                 GROUP BY x.matricula_evaluado
            )
            SELECT RANK() OVER (ORDER BY sf.score_promedio DESC) AS posicion,
                   sf.matricula_evaluado                          AS matricula,
                   UPPER(ce.nombre)                               AS nombre,
                   ce.ooad_desc                                   AS ooad,
                   ce.tipo_ooad,
                   ce.titular_encargado,
                   sf.score_promedio,
                   CASE
                       WHEN sf.score_promedio >= 90 THEN 'Sobresaliente'
                       WHEN sf.score_promedio >= 80 THEN 'Muy Bueno'
                       WHEN sf.score_promedio >= 70 THEN 'Bueno'
                       WHEN sf.score_promedio >= 60 THEN 'Regular'
                       ELSE 'Área de oportunidad'
                   END AS categoria,
                   (SELECT clave_periodo FROM evaluaciones_cdi.cat_periodo
                     WHERE activo = true ORDER BY id_periodo DESC LIMIT 1) AS periodo
              FROM score_final sf
              JOIN evaluaciones_cdi.cat_evaluados ce
                ON ce.matricula = sf.matricula_evaluado
             ORDER BY posicion
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getEvaluacionesPorTipo() {
        String sql = """
            SELECT e.matricula_evaluado                        AS matricula,
                   te.descripcion                              AS tipo_evaluador,
                   te.peso,
                   ROUND(AVG(v.peso)::numeric, 2)              AS score_tipo,
                   ROUND((AVG(v.peso) * te.peso)::numeric, 2) AS score_ponderado,
                   COUNT(DISTINCT e.id_evaluacion)             AS num_evaluaciones
              FROM evaluaciones_cdi.evaluaciones e
              JOIN evaluaciones_cdi.cat_tipo_evaluador te
                ON e.id_tipo_evaluador = te.id_tipo_evaluador
              JOIN evaluaciones_cdi.detalle_evaluacion de
                ON e.id_evaluacion = de.id_evaluacion
              JOIN evaluaciones_cdi.cat_valoracion v
                ON de.id_valoracion = v.id_valoracion
              JOIN evaluaciones_cdi.cat_periodo cp
                ON cp.id_periodo = e.id_periodo
             WHERE cp.activo = true
             GROUP BY e.matricula_evaluado, te.id_tipo_evaluador, te.descripcion, te.peso
             ORDER BY e.matricula_evaluado, te.peso DESC
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getEvaluacionesPorCompetencia() {
        String sql = """
            WITH score_competencia_tipo AS (
                SELECT e.matricula_evaluado,
                       c.id_competencia,
                       c.des_competencia,
                       te.descripcion  AS tipo_evaluador,
                       te.peso,
                       AVG(v.peso)     AS score_competencia
                  FROM evaluaciones_cdi.evaluaciones e
                  JOIN evaluaciones_cdi.cat_tipo_evaluador te
                    ON e.id_tipo_evaluador = te.id_tipo_evaluador
                  JOIN evaluaciones_cdi.detalle_evaluacion de
                    ON e.id_evaluacion = de.id_evaluacion
                  JOIN evaluaciones_cdi.cat_pregunta p
                    ON de.id_pregunta = p.id_pregunta
                  JOIN evaluaciones_cdi.cat_competencias c
                    ON p.id_competencia = c.id_competencia
                  JOIN evaluaciones_cdi.cat_valoracion v
                    ON de.id_valoracion = v.id_valoracion
                 GROUP BY e.matricula_evaluado, c.id_competencia, c.des_competencia,
                          te.descripcion, te.peso
            )
            SELECT matricula_evaluado              AS matricula,
                   des_competencia                 AS competencia,
                   ROUND(SUM(score_competencia * peso)::numeric, 2) AS score_competencia
              FROM score_competencia_tipo
             GROUP BY matricula_evaluado, des_competencia
             ORDER BY matricula_evaluado, score_competencia DESC
            """;
        return jdbcTemplate.queryForList(sql);
    }

    public List<Map<String, Object>> getCalificaciones() {
        String sql = """
            SELECT matricula,
                   nombre,
                   ooad,
                   soft_skills,
                   gasto,
                   ups,
                   pnaec,
                   mst,
                   supervision,
                   remediacion,
                   total
              FROM public.calificaciones
             ORDER BY total DESC NULLS LAST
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
