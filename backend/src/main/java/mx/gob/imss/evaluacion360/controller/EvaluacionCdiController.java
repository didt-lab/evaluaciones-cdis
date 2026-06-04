package mx.gob.imss.evaluacion360.controller;

import mx.gob.imss.evaluacion360.service.EvaluacionCdiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/evaluaciones-cdi")
@CrossOrigin(origins = "*")
public class EvaluacionCdiController {

    private final EvaluacionCdiService service;

    public EvaluacionCdiController(EvaluacionCdiService service) {
        this.service = service;
    }

    @GetMapping("/evaluados")
    public ResponseEntity<List<Map<String, Object>>> getEvaluados() {
        return ResponseEntity.ok(service.getCatEvaluados());
    }

    @GetMapping("/escolaridad")
    public ResponseEntity<List<Map<String, Object>>> getEscolaridad() {
        return ResponseEntity.ok(service.getEscolaridadCdis());
    }

    @GetMapping("/sueldos")
    public ResponseEntity<List<Map<String, Object>>> getSueldos() {
        return ResponseEntity.ok(service.getSueldosCdis());
    }

    @GetMapping("/trayectoria")
    public ResponseEntity<List<Map<String, Object>>> getTrayectoria() {
        return ResponseEntity.ok(service.getTrayectoriaCdis());
    }

    @PostMapping("/fotos/batch")
    public ResponseEntity<Map<String, Object>> getFotosBatch(@RequestBody List<String> matriculas) {
        return ResponseEntity.ok(service.getFotosBatch(matriculas));
    }
}
