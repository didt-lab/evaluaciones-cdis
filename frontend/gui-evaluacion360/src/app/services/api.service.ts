import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {

  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getEscolaridadCdis(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/escolaridad`);
  }

  getSueldosCdis(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/sueldos`);
  }

  getTrayectoriaCdis(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/trayectoria`);
  }


  getCalificaciones(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/calificaciones`);
  }

  getFotosBatch(matriculas: string[]): Observable<Record<string, string>> {
    return this.http.post<Record<string, string>>(`${this.base}/api/evaluaciones-cdi/fotos/batch`, matriculas);
  }

  getEvaluacionesResumen(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/evaluaciones/resumen`);
  }

  getEvaluacionesPorTipo(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/evaluaciones/por-tipo`);
  }

  getEvaluacionesPorCompetencia(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/evaluaciones-cdi/evaluaciones/por-competencia`);
  }
}
