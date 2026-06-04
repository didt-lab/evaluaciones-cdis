import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TabViewModule } from 'primeng/tabview';
import { CarouselModule } from 'primeng/carousel';
import { DropdownModule } from 'primeng/dropdown';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    TableModule,
    TagModule,
    SkeletonModule,
    InputTextModule,
    ButtonModule,
    TabViewModule,
    CarouselModule,
    DropdownModule
  ],
  template: `
    <div class="ev-container">

      <!-- Título -->
      <div class="ev-header">
        <div class="ev-header-left">
          <h1 class="ev-title">PROCESO DE EVALUACIÓN CDIS</h1>
          <span class="ev-subtitle">Escolaridad · Coordinadores de Informática · DIDT</span>
        </div>
      </div>

      <!-- KPIs -->
      @if (cargando) {
        <div class="kpi-grid">
          @for (i of [1,2,3,4]; track i) {
            <div class="kpi-card"><p-skeleton height="80px" borderRadius="12px"/></div>
          }
        </div>
      } @else {
        <div class="kpi-grid">
          <div class="kpi-card" (click)="setFiltro('')" [class.kpi-active]="filtroEscolaridad === ''">
            <div class="kpi-icon kpi-icon-blue"><i class="pi pi-users"></i></div>
            <div class="kpi-info">
              <span class="kpi-value">{{ totalCdis }}</span>
              <span class="kpi-label">Total CDIs</span>
            </div>
          </div>
          <div class="kpi-card" (click)="setFiltro('licenciatura')" [class.kpi-active]="filtroEscolaridad === 'licenciatura'">
            <div class="kpi-icon kpi-icon-green"><i class="pi pi-graduation-cap"></i></div>
            <div class="kpi-info">
              <span class="kpi-value">{{ conLicenciatura }}</span>
              <span class="kpi-label">Con Licenciatura / Ingeniería</span>
            </div>
          </div>
          <div class="kpi-card" (click)="setFiltro('maestria')" [class.kpi-active]="filtroEscolaridad === 'maestria'">
            <div class="kpi-icon kpi-icon-gold"><i class="pi pi-star-fill"></i></div>
            <div class="kpi-info">
              <span class="kpi-value">{{ conMaestria }}</span>
              <span class="kpi-label">Con Maestría</span>
            </div>
          </div>
          <div class="kpi-card" (click)="setFiltro('doctorado')" [class.kpi-active]="filtroEscolaridad === 'doctorado'">
            <div class="kpi-icon kpi-icon-teal"><i class="pi pi-verified"></i></div>
            <div class="kpi-info">
              <span class="kpi-value">{{ conDoctorado }}</span>
              <span class="kpi-label">Con Doctorado</span>
            </div>
          </div>
        </div>
      }

      <!-- Pestañas -->
      <p-tabView styleClass="ev-tabs" (onChange)="onTabChange($event.index)">

        <!-- ── Pestaña 1: Información General ── -->
        <p-tabPanel>
          <ng-template pTemplate="header">
            <i class="pi pi-table" style="margin-right:6px"></i> Información General
          </ng-template>

          <div class="ev-card">
            <div class="ev-card-header">
              <i class="pi pi-table"></i>
              <span>CDIs · Información General</span>
              <div class="ev-card-header-actions">
                <div class="busqueda-wrap">
                  <i class="pi pi-search"></i>
                  <input pInputText type="text" [(ngModel)]="busqueda"
                    (input)="recalcularTablaBase()"
                    placeholder="Buscar..." class="busqueda-input"/>
                </div>
              </div>
            </div>

            @if (cargando) {
              <div style="padding: 16px;">
                @for (i of [1,2,3,4,5,6,7,8]; track i) {
                  <p-skeleton height="44px" styleClass="mb-2" borderRadius="6px"/>
                }
              </div>
            } @else if (error) {
              <div class="ev-error">
                <i class="pi pi-exclamation-triangle"></i>
                <span>{{ error }}</span>
              </div>
            } @else {
              <p-table
                [value]="datosTablaBase"
                dataKey="matricula"
                [expandedRowKeys]="expandedRowKeys"
                styleClass="tabla-ev"
                [rowHover]="true"
                [paginator]="true"
                [rows]="15"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="{first}-{last} de {totalRecords}"
                [scrollable]="true">

                <ng-template pTemplate="header">
                  <tr>
                    <th style="width:48px; min-width:48px">#</th>
                    <th pSortableColumn="nombre" style="min-width:240px">Nombre <p-sortIcon field="nombre"/></th>
                    <th style="width:110px; min-width:110px">Matrícula</th>
                    <th pSortableColumn="des_ooad" style="min-width:130px">OOAD <p-sortIcon field="des_ooad"/></th>
                    <th pSortableColumn="tipo_ooad" style="min-width:120px">Tipo OOAD <p-sortIcon field="tipo_ooad"/></th>
                    <th pSortableColumn="titular_encargado" style="min-width:160px">Titular / Encargado <p-sortIcon field="titular_encargado"/></th>
                    <th style="min-width:240px">Detalle</th>
                  </tr>
                </ng-template>

                <ng-template pTemplate="body" let-row let-i="rowIndex">
                  <tr [class.row-exp-esc]="getRowTipo(row.matricula) === 'escolaridad'"
                      [class.row-exp-sue]="getRowTipo(row.matricula) === 'sueldos'"
                      [class.row-exp-tray]="getRowTipo(row.matricula) === 'trayectoria'">
                    <td style="width:48px"><span class="idx-badge">{{ i + 1 }}</span></td>
                    <td>
                      <div class="cdi-nombre-cell">
                        @if (getFoto(row.matricula)) {
                          <img [src]="'data:image/jpeg;base64,' + getFoto(row.matricula)" class="cdi-avatar" [alt]="row.nombre"/>
                        } @else {
                          <span class="cdi-avatar-placeholder">{{ formatNombre(row.nombre).charAt(0) }}</span>
                        }
                        <div class="cdi-nombre">{{ formatNombre(row.nombre) }}</div>
                      </div>
                    </td>
                    <td><span class="cdi-matricula-cell">{{ row.matricula }}</span></td>
                    <td><span class="ooad-chip">{{ row.des_ooad || row.desc_ooad || '—' }}</span></td>
                    <td>
                      @if (cargandoSueldos) { <p-skeleton height="18px" width="90px" borderRadius="4px"/> }
                      @else { <span class="tipo-ooad-chip">{{ row.tipo_ooad || '—' }}</span> }
                    </td>
                    <td>
                      @if (cargandoSueldos) { <p-skeleton height="18px" borderRadius="4px"/> }
                      @else { <span class="escolaridad-nombre">{{ row.titular_encargado || '—' }}</span> }
                    </td>
                    <td>
                      <div class="detalle-btns">
                        <button class="det-btn det-btn-esc"
                          [class.det-btn-active]="getRowTipo(row.matricula) === 'escolaridad'"
                          (click)="setRowDetalle(row, 'escolaridad')">
                          <i class="pi pi-graduation-cap"></i> Escolaridad
                        </button>
                        <button class="det-btn det-btn-sue"
                          [class.det-btn-active]="getRowTipo(row.matricula) === 'sueldos'"
                          (click)="setRowDetalle(row, 'sueldos')">
                          <i class="pi pi-dollar"></i> Sueldo
                        </button>
                        <button class="det-btn det-btn-tray"
                          [class.det-btn-active]="getRowTipo(row.matricula) === 'trayectoria'"
                          (click)="setRowDetalle(row, 'trayectoria')">
                          <i class="pi pi-map"></i> Trayectoria
                        </button>
                        @if (expandedRowKeys[row.matricula]) {
                          <button class="det-btn det-btn-close" (click)="setRowDetalle(row, '')">
                            <i class="pi pi-times"></i>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                </ng-template>

                <ng-template pTemplate="rowexpansion" let-row>
                  <tr>
                    <td colspan="7" style="padding:0 !important">

                      @if (getRowTipo(row.matricula) === 'escolaridad') {
                        <div class="detail-exp-container detail-exp-esc">
                          <div class="detail-exp-label">
                            <i class="pi pi-graduation-cap"></i>
                            <span>Escolaridad · {{ formatNombre(row.nombre) }}</span>
                          </div>
                          <div class="detail-exp-grid">
                            <div class="detail-exp-item">
                              <span class="detail-exp-key">Licenciatura / Ingeniería</span>
                              <span class="detail-exp-val">{{ row.des_licenciatura || '—' }}</span>
                              @if (row.cedula_licenciatura) {
                                <span class="detail-exp-sub">Cédula: {{ row.cedula_licenciatura }}</span>
                              }
                            </div>
                            <div class="detail-exp-item">
                              <span class="detail-exp-key">Maestría</span>
                              <span class="detail-exp-val">{{ row.des_programa_maestria || '—' }}</span>
                              @if (row.cedula_maestria) {
                                <span class="detail-exp-sub">Cédula: {{ row.cedula_maestria }}</span>
                              }
                            </div>
                            <div class="detail-exp-item">
                              <span class="detail-exp-key">Doctorado</span>
                              <span class="detail-exp-val">{{ row.des_programa_doctorado || '—' }}</span>
                              @if (row.cedula_doctorado) {
                                <span class="detail-exp-sub">Cédula: {{ row.cedula_doctorado }}</span>
                              }
                            </div>
                            <div class="detail-exp-item">
                              <span class="detail-exp-key">Total movimientos escolaridad</span>
                              <span class="detail-exp-val">
                                <span class="mov-badge">{{ row.tot_movimientos || '0' }}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      }

                      @if (getRowTipo(row.matricula) === 'sueldos') {
                        <div class="detail-exp-container detail-exp-sue">
                          <div class="detail-exp-label">
                            <i class="pi pi-dollar"></i>
                            <span>Sueldo · {{ formatNombre(row.nombre) }}</span>
                          </div>
                          @if (cargandoSueldos) {
                            <p-skeleton height="60px" borderRadius="8px"/>
                          } @else {
                            <div class="detail-exp-grid">
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Puesto</span>
                                <span class="detail-exp-val">{{ row.desc_puesto || '—' }}</span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Nivel Actual</span>
                                <span class="detail-exp-val"><span class="ooad-chip">{{ row.nivel_actual || '—' }}</span></span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Total Percepciones (Mayo)</span>
                                <span class="detail-exp-val sueldo-val">{{ row.total_percepciones_mayo_bruto | number:'1.2-2' }}</span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Nuevo Nivel</span>
                                <span class="detail-exp-val"><span class="nivel-badge nivel-mae">{{ row.nuevo_nivel || '—' }}</span></span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Nuevo Sueldo Bruto</span>
                                <span class="detail-exp-val sueldo-nuevo">{{ row.nuevo_sueldo_bruto_mens | number:'1.2-2' }}</span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">Diferencia</span>
                                <span class="detail-exp-val diferencia-val">+{{ row.diferencia | number:'1.2-2' }}</span>
                              </div>
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">% Incremento</span>
                                <span class="detail-exp-val"><span class="pct-badge">{{ row.pct_incremento | number:'1.1-1' }}%</span></span>
                              </div>
                            </div>
                          }
                        </div>
                      }

                      @if (getRowTipo(row.matricula) === 'trayectoria') {
                        <div class="tray-exp-container">
                          <div class="tray-exp-label">
                            <i class="pi pi-map"></i>
                            <span>Trayectoria · {{ formatNombre(row.nombre) }}</span>
                            @if (getAntiguedad(row.matricula) != null) {
                              <span class="tray-exp-antiguedad" style="margin-left:4px">{{ getAntiguedad(row.matricula) }} año(s) antigüedad</span>
                            }
                          </div>
                          @if (cargandoTrayectoria) {
                            <p-skeleton height="56px" borderRadius="8px"/>
                          } @else if (getMovimientos(row.matricula).length === 0) {
                            <span class="sin-dato-txt" style="padding:8px 0; display:block">Sin trayectoria registrada</span>
                          } @else {
                            <div class="tray-exp-timeline">
                              @for (mov of getMovimientos(row.matricula); track mov.num_movimiento; let last = $last; let first = $first) {
                                <div class="tray-exp-item">
                                  <div class="tray-exp-connector">
                                    <div class="tray-exp-line-left"  [class.invisible]="first"></div>
                                    <div class="tray-exp-dot" [class.tray-exp-dot-current]="last"></div>
                                    <div class="tray-exp-line-right" [class.invisible]="last"></div>
                                  </div>
                                  <div class="tray-exp-content">
                                    <span class="tray-exp-fecha">{{ mov.fec_movimiento || '—' }}</span>
                                    @if (mov.des_puesto_nuevo) {
                                      <span class="tray-exp-puesto">{{ mov.des_puesto_nuevo }}</span>
                                    }
                                    @if (mov.des_departamento_nuevo) {
                                      <span class="tray-exp-dept">{{ mov.des_departamento_nuevo }}</span>
                                    }
                                  </div>
                                </div>
                              }
                            </div>
                          }
                        </div>
                      }

                    </td>
                  </tr>
                </ng-template>

                <ng-template pTemplate="emptymessage">
                  <tr><td colspan="7" style="text-align:center; padding: 32px; color:#9ca3af;">Sin resultados</td></tr>
                </ng-template>
              </p-table>
            }
          </div>
        </p-tabPanel>

        <!-- ── Pestaña 2: Rankings ── -->
        <p-tabPanel>
          <ng-template pTemplate="header">
            <i class="pi pi-trophy" style="margin-right:6px"></i> Rankings
          </ng-template>

          <div class="ev-card">
            <div class="ev-card-header">
              <i class="pi pi-graduation-cap"></i>
              <span>Ranking Académico</span>
            </div>
            @if (cargando) {
              <div style="padding: 16px;">
                @for (i of [1,2,3,4,5]; track i) {
                  <p-skeleton height="64px" styleClass="mb-2" borderRadius="8px"/>
                }
              </div>
            } @else {
              <div class="ranking-lista">
                @for (row of ranking; track row.matricula) {
                  <div class="ranking-item"
                       [class.ranking-top1]="row.rankPosition === 1"
                       [class.ranking-top2]="row.rankPosition === 2"
                       [class.ranking-top3]="row.rankPosition === 3">
                    <div class="ranking-pos">
                      @if (row.rankPosition === 1) { <span class="medalla">🥇</span> }
                      @else if (row.rankPosition === 2) { <span class="medalla">🥈</span> }
                      @else if (row.rankPosition === 3) { <span class="medalla">🥉</span> }
                      @else { <span class="ranking-num">{{ row.rankPosition }}</span> }
                    </div>
                    <div class="ranking-foto">
                      @if (getFoto(row.matricula)) {
                        <img [src]="'data:image/jpeg;base64,' + getFoto(row.matricula)" class="cdi-avatar" [alt]="row.nombre"/>
                      } @else {
                        <span class="cdi-avatar-placeholder">{{ formatNombre(row.nombre).charAt(0) }}</span>
                      }
                    </div>
                    <div class="ranking-info">
                      <div class="ranking-nombre">{{ formatNombre(row.nombre) }}</div>
                      <div class="ranking-ooad">{{ row.des_ooad }}</div>
                    </div>
                    <div class="ranking-nivel">
                      @if (row.des_programa_doctorado) {
                        <span class="nivel-badge nivel-doc">Doctorado</span>
                      } @else if (row.des_programa_maestria) {
                        <span class="nivel-badge nivel-mae">Maestría</span>
                      } @else if (row.des_licenciatura) {
                        <span class="nivel-badge nivel-lic">Licenciatura</span>
                      }
                    </div>
                    <div class="ranking-score">
                      <span class="score-val">{{ row.puntaje }}</span>
                      <span class="score-label">pts</span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </p-tabPanel>

        <!-- ── Pestaña 3: Perfiles ── -->
        <p-tabPanel>
          <ng-template pTemplate="header">
            <i class="pi pi-id-card" style="margin-right:6px"></i> Perfiles
          </ng-template>

          @if (cargando) {
            <div class="kpi-grid" style="margin-top:8px">
              @for (i of [1,2,3]; track i) {
                <p-skeleton height="340px" borderRadius="16px"/>
              }
            </div>
          } @else {

            <!-- Barra de filtros -->
            <div class="perfil-filtros-bar">
              <!-- Chips escolaridad -->
              <div class="perfil-chips">
                <button class="perfil-chip" [class.perfil-chip-active]="filtroPerfilEscolaridad === ''"
                        (click)="setFiltroPerfilEscolaridad('')">
                  <i class="pi pi-users"></i> Todos
                </button>
                <button class="perfil-chip" [class.perfil-chip-active]="filtroPerfilEscolaridad === 'licenciatura'"
                        (click)="setFiltroPerfilEscolaridad('licenciatura')">
                  <i class="pi pi-graduation-cap"></i> Licenciatura
                </button>
                <button class="perfil-chip" [class.perfil-chip-active]="filtroPerfilEscolaridad === 'maestria'"
                        (click)="setFiltroPerfilEscolaridad('maestria')">
                  <i class="pi pi-star"></i> Maestría
                </button>
                <button class="perfil-chip" [class.perfil-chip-active]="filtroPerfilEscolaridad === 'doctorado'"
                        (click)="setFiltroPerfilEscolaridad('doctorado')">
                  <i class="pi pi-verified"></i> Doctorado
                </button>
              </div>

              <!-- Dropdown rango salarial -->
              <p-dropdown
                [options]="rangosSalariales"
                [(ngModel)]="filtroPerfilSalario"
                optionLabel="label"
                optionValue="value"
                appendTo="body"
                [disabled]="cargandoSueldos"
                (onChange)="aplicarFiltros()"
                [style]="{'min-width':'200px','font-size':'13px'}"/>

              <!-- Buscador -->
              <div class="perfil-busqueda-wrap">
                <i class="pi pi-search"></i>
                <input pInputText type="text" [(ngModel)]="busquedaPerfil"
                  (input)="aplicarFiltros()"
                  placeholder="Buscar por nombre o matrícula..."
                  class="perfil-busqueda-input"/>
              </div>

              <!-- Contador + limpiar -->
              <div class="perfil-filtros-meta">
                <span class="perfil-count">
                  <strong>{{ perfilesFiltrados.length }}</strong> de {{ datosConSueldos.length }}
                </span>
                @if (hayFiltrosPerfil) {
                  <button class="perfil-limpiar" (click)="limpiarFiltrosPerfil()">
                    <i class="pi pi-times"></i> Limpiar
                  </button>
                }
              </div>
            </div>

            @if (!carouselVisible) {
              <div style="height: 450px;"></div>
            } @else if (perfilesFiltrados.length === 0) {
              <div class="perfil-empty">
                <i class="pi pi-filter-slash"></i>
                <span>Sin resultados para los filtros seleccionados</span>
              </div>
            } @else {
            <p-carousel
              [value]="perfilesFiltrados"
              [numVisible]="4"
              [numScroll]="1"
              [responsiveOptions]="carouselResponsive"
              styleClass="perfil-carousel">
              <ng-template let-cdi pTemplate="item">
                <div class="perfil-card">

                  <!-- Header con gradiente -->
                  <div class="perfil-header">
                    <span class="perfil-ooad-tag">{{ cdi.des_ooad || '—' }}</span>
                    <div class="perfil-foto-wrap">
                      @if (getFoto(cdi.matricula)) {
                        <img [src]="'data:image/jpeg;base64,' + getFoto(cdi.matricula)"
                             class="perfil-foto" [alt]="cdi.nombre"/>
                      } @else {
                        <div class="perfil-foto-placeholder">
                          {{ formatNombre(cdi.nombre).charAt(0) }}
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Cuerpo -->
                  <div class="perfil-body">

                    <!-- Nombre + matrícula -->
                    <div class="perfil-nombre">{{ formatNombre(cdi.nombre) }}</div>
                    <div class="perfil-matricula">{{ cdi.matricula }}</div>

                    <!-- ── Sección: Escolaridad ── -->
                    <div class="card-seccion">
                      <div class="card-seccion-header">
                        <i class="pi pi-graduation-cap"></i>
                        <span>Escolaridad</span>
                      </div>
                      <div class="perfil-escolaridad">
                        @if (cdi.des_licenciatura) {
                          <div class="perfil-nivel-row nivel-activo">
                            <span class="perfil-nivel-badge nivel-lic">LIC</span>
                            <span class="perfil-nivel-nombre">{{ cdi.des_licenciatura }}</span>
                          </div>
                        }
                        @if (cdi.des_programa_maestria) {
                          <div class="perfil-nivel-row nivel-activo">
                            <span class="perfil-nivel-badge nivel-mae">MTE</span>
                            <span class="perfil-nivel-nombre">{{ cdi.des_programa_maestria }}</span>
                          </div>
                        }
                        @if (cdi.des_programa_doctorado) {
                          <div class="perfil-nivel-row nivel-activo">
                            <span class="perfil-nivel-badge nivel-doc">DOC</span>
                            <span class="perfil-nivel-nombre">{{ cdi.des_programa_doctorado }}</span>
                          </div>
                        }
                        @if (!cdi.des_licenciatura && !cdi.des_programa_maestria && !cdi.des_programa_doctorado) {
                          <span class="sin-dato-txt">Sin registro</span>
                        }
                      </div>
                    </div>

                    <!-- ── Sección: Sueldo ── -->
                    @if (cdi.nuevo_sueldo_bruto_mens) {
                      <div class="card-seccion">
                        <div class="card-seccion-header">
                          <i class="pi pi-dollar"></i>
                          <span>Nuevo Sueldo Bruto</span>
                        </div>
                        <div class="perfil-sueldo-highlight">
                          <span class="perfil-sueldo-monto-grande">{{ cdi.nuevo_sueldo_bruto_mens | number:'1.2-2' }}</span>
                          <span class="perfil-pct-badge">+{{ cdi.pct_incremento | number:'1.1-1' }}%</span>
                        </div>
                      </div>
                    } @else if (cargandoSueldos) {
                      <div class="card-seccion">
                        <p-skeleton height="52px" borderRadius="8px"/>
                      </div>
                    }

                    <!-- ── Sección: Trayectoria (timeline) ── -->
                    @if (getMovimientos(cdi.matricula).length > 0) {
                      <div class="card-seccion">
                        <div class="card-seccion-header">
                          <i class="pi pi-map"></i>
                          <span>Trayectoria</span>
                          @if (getAntiguedad(cdi.matricula) != null) {
                            <span class="traj-total-badge" style="margin-left:4px;background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">{{ getAntiguedad(cdi.matricula) }} año(s)</span>
                          }
                        </div>
                        <div class="timeline">
                          @for (mov of getMovimientos(cdi.matricula); track mov.num_movimiento; let last = $last) {
                            <div class="timeline-item" [class.timeline-last]="last">
                              <div class="timeline-dot" [class.timeline-dot-last]="last"></div>
                              <div class="timeline-line" [class.hidden]="last"></div>
                              <div class="timeline-content">
                                <div class="timeline-header">
                                  <span class="timeline-fecha">{{ mov.fec_movimiento }}</span>
                                </div>
                                @if (mov.des_puesto_nuevo) {
                                  <div class="timeline-puesto">{{ mov.des_puesto_nuevo }}</div>
                                }
                                @if (mov.des_departamento_nuevo) {
                                  <div class="timeline-dept">{{ mov.des_departamento_nuevo }}</div>
                                }
                              </div>
                            </div>
                          }
                        </div>
                      </div>
                    } @else if (cargandoTrayectoria) {
                      <div class="card-seccion">
                        <p-skeleton height="80px" borderRadius="8px"/>
                      </div>
                    }

                  </div>

                </div>
              </ng-template>
            </p-carousel>
            }
          }
        </p-tabPanel>

      </p-tabView>
    </div>
  `,
  styles: [`
    .ev-container { padding: 24px; background: #f5f6f7; min-height: 100%; }

    /* Header */
    .ev-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .ev-title { font-size: 22px; font-weight: 700; color: #13322b; margin: 0 0 4px 0; letter-spacing: 0.5px; }
    .ev-subtitle { font-size: 13px; color: #6b7280; }

    /* KPIs */
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }

    .kpi-card {
      background: white; border-radius: 12px; padding: 20px;
      display: flex; align-items: center; gap: 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.07); border: 2px solid #e5e7eb;
      cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;

      &:hover { border-color: #0aa16e; }
      &.kpi-active { border-color: #006455; box-shadow: 0 0 0 3px rgba(0,100,85,0.12); }
    }

    .kpi-icon {
      width: 48px; height: 48px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      i { font-size: 22px; color: white; }
    }
    .kpi-icon-blue  { background: linear-gradient(135deg, #1976d2, #42a5f5); }
    .kpi-icon-green { background: linear-gradient(135deg, #13322b, #0aa16e); }
    .kpi-icon-gold  { background: linear-gradient(135deg, #f57f17, #ffd54f); }
    .kpi-icon-teal  { background: linear-gradient(135deg, #00695c, #26a69a); }

    .kpi-info { display: flex; flex-direction: column; gap: 2px; }
    .kpi-value { font-size: 28px; font-weight: 700; color: #13322b; line-height: 1; }
    .kpi-label { font-size: 12px; color: #6b7280; font-weight: 500; }

    /* Layout */
    .ev-content-grid { display: grid; grid-template-columns: 1fr 320px; gap: 16px; }

    /* Card */
    .ev-card {
      background: white; border-radius: 12px;
      border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      overflow: hidden;
    }

    .ev-card-header {
      display: flex; align-items: center; gap: 8px;
      padding: 14px 20px; border-bottom: 1px solid #f0f0f0;
      background: #fafafa; font-size: 14px; font-weight: 600; color: #13322b;
      i { color: #0aa16e; font-size: 15px; }
    }

    .ev-card-header-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .filtros-escolaridad {
      display: flex;
      gap: 6px;
    }

    .filtro-btn {
      padding: 5px 12px;
      border-radius: 20px;
      border: 1px solid #d1d5db;
      background: white;
      color: #6b7280;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: all 0.2s;
      white-space: nowrap;

      i { font-size: 11px; }
      &:hover { border-color: #0aa16e; color: #0aa16e; }
      &.active { background: #0aa16e; color: white; border-color: #0aa16e; }
    }

    .busqueda-wrap {
      display: flex; align-items: center; gap: 6px;
      height: 32px; padding: 0 10px; width: 200px;
      border: 1px solid #d1d5db; border-radius: 6px; background: white;
      &:focus-within { border-color: #006455; box-shadow: 0 0 0 2px rgba(0,100,85,0.12); }
      i { font-size: 13px; color: #9ca3af; flex-shrink: 0; }
    }
    .busqueda-input {
      flex: 1; height: 100% !important; border: none !important;
      outline: none !important; box-shadow: none !important;
      padding: 0 !important; font-size: 13px !important; background: transparent;
    }

    /* Tabla */
    :host ::ng-deep .tabla-ev {
      .p-datatable-thead > tr > th {
        background: #f4f7fc !important; color: #374957 !important;
        font-size: 12px !important; font-weight: 700 !important;
        text-transform: uppercase; letter-spacing: 0.4px;
        padding: 12px 16px !important; border: none !important;
        border-bottom: 1px solid #e5e7eb !important;
      }
      .p-datatable-tbody > tr > td {
        padding: 10px 16px !important; border-bottom: 1px solid #f3f4f6 !important;
        font-size: 13px; vertical-align: middle;
      }
      .p-datatable-tbody > tr:hover > td { background: #f0fdf4 !important; }
      .p-paginator { background: #fafafa !important; border-top: 1px solid #e5e7eb !important; }
    }

    .idx-badge {
      width: 24px; height: 24px; border-radius: 50%;
      background: #f3f4f6; color: #6b7280;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 600;
    }

    .cdi-nombre-cell {
      display: flex; align-items: center; gap: 8px;
    }

    .cdi-avatar {
      width: 38px; height: 38px; border-radius: 50%;
      object-fit: cover; flex-shrink: 0;
      border: 1px solid #e5e7eb;
    }

    .cdi-avatar-placeholder {
      width: 38px; height: 38px; border-radius: 50%;
      background: linear-gradient(135deg, #006455, #0aa16e);
      color: white; font-size: 14px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    .cdi-nombre {
      font-weight: 600; color: #1f2937; font-size: 13px;
    }
    .cdi-matricula { font-size: 11px; color: #9ca3af; margin-top: 1px; }

    .ooad-chip {
      background: #eff6ff; color: #1d4ed8;
      padding: 2px 8px; border-radius: 12px;
      font-size: 11px; font-weight: 500; white-space: nowrap;
    }

    .escolaridad-item { display: flex; flex-direction: column; gap: 1px; }
    .escolaridad-nombre {
      font-size: 12px; color: #1f2937; font-weight: 500;
    }
    .escolaridad-cedula { font-size: 11px; color: #6b7280; white-space: nowrap; }
    .sin-dato { color: #d1d5db; font-size: 13px; }
    .cdi-matricula-cell { font-size: 12px; color: #6b7280; font-family: monospace; white-space: nowrap; }
    .mov-badge {
      background: #f0fdf4; color: #15803d;
      padding: 2px 8px; border-radius: 12px;
      font-size: 12px; font-weight: 600;
    }

    /* Error */
    .ev-error {
      padding: 32px; display: flex; align-items: center;
      justify-content: center; gap: 8px; color: #dc2626;
      font-size: 14px;
      i { font-size: 20px; }
    }

    /* Tabs */
    :host ::ng-deep .ev-tabs {
      .p-tabview-nav { background: transparent; border: none; border-bottom: 2px solid #e5e7eb; margin-bottom: 16px; }
      .p-tabview-nav li .p-tabview-nav-link {
        background: transparent; border: none; color: #6b7280;
        font-weight: 600; font-size: 14px; padding: 10px 20px;
        border-bottom: 2px solid transparent; margin-bottom: -2px;
        &:hover { color: #006455; }
      }
      .p-tabview-nav li.p-highlight .p-tabview-nav-link {
        color: #006455; border-bottom-color: #006455;
      }
      .p-tabview-panels { padding: 0; background: transparent; }
    }

    /* Sueldos */
    .sueldo-val { font-size: 13px; color: #1f2937; font-variant-numeric: tabular-nums; }
    .sueldo-nuevo { font-size: 13px; color: #15803d; font-weight: 700; font-variant-numeric: tabular-nums; }
    .diferencia-val { font-size: 13px; color: #0aa16e; font-weight: 600; font-variant-numeric: tabular-nums; }
    .pct-badge {
      background: #dcfce7; color: #15803d;
      padding: 2px 8px; border-radius: 12px;
      font-size: 12px; font-weight: 700;
    }

    /* Ranking */
    .ranking-lista { padding: 16px; display: flex; flex-direction: column; gap: 10px; }

    .ranking-item {
      display: flex; align-items: center; gap: 16px;
      padding: 14px 16px; border-radius: 10px;
      background: #fafafa; border: 1px solid #f0f0f0;
      transition: box-shadow 0.2s;
      &:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    }

    .ranking-top1 { background: #fffbeb; border-color: #fcd34d; }
    .ranking-top2 { background: #f8fafc; border-color: #cbd5e1; }
    .ranking-top3 { background: #fff7f0; border-color: #fdba74; }

    .ranking-pos { width: 40px; text-align: center; flex-shrink: 0; }
    .medalla { font-size: 24px; }
    .ranking-num {
      width: 28px; height: 28px; border-radius: 50%;
      background: #f3f4f6; color: #6b7280;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700;
    }

    .ranking-foto { flex-shrink: 0; }

    .ranking-info { flex: 1; min-width: 0; }
    .ranking-nombre { font-weight: 700; font-size: 13px; color: #1f2937; }
    .ranking-ooad { font-size: 12px; color: #6b7280; margin-top: 2px; }

    .ranking-nivel { flex-shrink: 0; }
    .nivel-badge {
      padding: 4px 12px; border-radius: 20px;
      font-size: 12px; font-weight: 600;
    }
    .nivel-doc { background: #ede9fe; color: #6d28d9; }
    .nivel-mae { background: #dbeafe; color: #1d4ed8; }
    .nivel-lic { background: #dcfce7; color: #15803d; }

    .ranking-score {
      display: flex; flex-direction: column; align-items: center;
      min-width: 48px;
    }
    .score-val { font-size: 22px; font-weight: 800; color: #006455; line-height: 1; }
    .score-label { font-size: 10px; color: #9ca3af; text-transform: uppercase; }

    /* Carousel perfiles */
    :host ::ng-deep .perfil-carousel {
      .p-carousel-item {
        padding: 6px 8px;
        flex: 0 0 25% !important;
        max-width: 25% !important;
      }
      .p-carousel-content { will-change: transform; }
      .p-carousel-items-container { will-change: transform; }
      .p-carousel-indicators { display: none; }
      .p-carousel-prev, .p-carousel-next {
        color: #006455;
        &:hover { background: rgba(0,100,85,0.08) !important; }
      }
    }

    .perfil-card {
      background: white; border-radius: 14px;
      border: 1px solid #e5e7eb;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      overflow: hidden;
      height: 420px;
      display: flex; flex-direction: column;
    }

    .perfil-header {
      background: linear-gradient(135deg, #006455 0%, #0aa16e 100%);
      padding: 14px 16px 36px;
      position: relative;
      display: flex; justify-content: space-between; align-items: flex-start;
    }

    .perfil-ooad-tag {
      background: rgba(255,255,255,0.2);
      color: white; font-size: 10px; font-weight: 700;
      padding: 3px 8px; border-radius: 10px;
      letter-spacing: 0.3px; backdrop-filter: blur(4px);
    }

    .perfil-foto-wrap {
      position: absolute; bottom: -38px; left: 50%; transform: translateX(-50%);
    }

    .perfil-foto {
      width: 77px; height: 77px; border-radius: 50%;
      object-fit: cover; border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }

    .perfil-foto-placeholder {
      width: 77px; height: 77px; border-radius: 50%;
      background: #e5e7eb; color: #006455;
      font-size: 31px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }

    .perfil-body {
      padding: 48px 16px 16px;
      display: flex; flex-direction: column; align-items: center;
      flex: 1;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: #d1d5db transparent;
      &::-webkit-scrollbar { width: 4px; }
      &::-webkit-scrollbar-track { background: transparent; }
      &::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
    }

    .perfil-nombre {
      font-size: 13px; font-weight: 700; color: #1f2937;
      text-align: center; line-height: 1.3; margin-bottom: 3px;
    }

    .perfil-matricula {
      font-size: 11px; color: #9ca3af; font-family: monospace; margin-bottom: 0;
    }

    .perfil-divider {
      width: 100%; height: 1px; background: #f0f0f0; margin: 12px 0 10px;
    }

    .perfil-seccion-titulo {
      font-size: 10px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: 0.5px;
      align-self: flex-start; margin-bottom: 8px;
    }

    .perfil-escolaridad {
      width: 100%; display: flex; flex-direction: column; gap: 6px;
    }

    .perfil-nivel-row {
      display: flex; align-items: center; gap: 8px;
      opacity: 0.35;
      &.nivel-activo { opacity: 1; }
    }

    .perfil-nivel-badge {
      padding: 2px 6px; border-radius: 5px;
      font-size: 9px; font-weight: 800; flex-shrink: 0;
      letter-spacing: 0.3px;
    }

    .perfil-nivel-nombre {
      font-size: 11px; color: #374151; line-height: 1.3;
    }

    /* Sueldos en card */
    .perfil-sueldo-highlight {
      width: 100%; display: flex; align-items: center; justify-content: space-between;
      background: #f0fdf4; border-radius: 8px; padding: 8px 10px;
    }

    .perfil-sueldo-monto-grande {
      font-size: 15px; font-weight: 800; color: #15803d;
      font-variant-numeric: tabular-nums;
    }

    .perfil-pct-badge {
      background: #dcfce7; color: #15803d;
      padding: 2px 7px; border-radius: 10px;
      font-size: 11px; font-weight: 800;
    }

    .perfil-busqueda-wrap {
      flex: 1; min-width: 200px; max-width: 280px;
      display: flex; align-items: center; gap: 6px;
      height: 32px; padding: 0 10px;
      border: 1px solid #d1d5db; border-radius: 6px; background: white;
      &:focus-within { border-color: #006455; box-shadow: 0 0 0 2px rgba(0,100,85,0.12); }
      i { font-size: 13px; color: #9ca3af; flex-shrink: 0; }
    }
    .perfil-busqueda-input {
      flex: 1; height: 100% !important; border: none !important;
      outline: none !important; box-shadow: none !important;
      padding: 0 !important; font-size: 13px !important; background: transparent;
    }

    /* Trayectoria en cards */
    .perfil-trayectoria {
      width: 100%; display: flex; flex-direction: column; gap: 5px;
    }

    .traj-row {
      display: flex; align-items: flex-start; gap: 6px;
      font-size: 11px; color: #4b5563;
      i { font-size: 11px; color: #0aa16e; margin-top: 1px; flex-shrink: 0; }
    }

    .traj-valor {
      font-weight: 600; color: #1f2937;
    }

    .traj-chip {
      align-self: flex-start;
      background: #f0fdf4; color: #15803d;
      border: 1px solid #bbf7d0;
      padding: 2px 8px; border-radius: 10px;
      font-size: 10px; font-weight: 600;
    }

    .traj-dept {
      font-size: 10px; color: #6b7280;
      line-height: 1.3;
    }

    /* Filtros pestaña Perfiles */
    .perfil-filtros-bar {
      display: flex; align-items: center; gap: 12px;
      flex-wrap: wrap;
      background: white; border-radius: 10px;
      border: 1px solid #e5e7eb;
      padding: 12px 16px; margin-bottom: 16px;
    }

    .perfil-chips {
      display: flex; gap: 6px; flex-wrap: wrap;
    }

    .perfil-chip {
      display: flex; align-items: center; gap: 5px;
      padding: 6px 14px; border-radius: 20px;
      border: 1px solid #d1d5db; background: white;
      color: #6b7280; font-size: 12px; font-weight: 500;
      cursor: pointer; transition: all 0.18s;
      i { font-size: 11px; }
      &:hover { border-color: #006455; color: #006455; }
    }

    .perfil-chip-active {
      background: #006455; color: white;
      border-color: #006455;
      &:hover { color: white; }
    }


    .perfil-filtros-meta {
      margin-left: auto; display: flex; align-items: center; gap: 10px;
    }

    .perfil-count {
      font-size: 12px; color: #6b7280;
      strong { color: #006455; font-weight: 700; }
    }

    .perfil-limpiar {
      display: flex; align-items: center; gap: 4px;
      padding: 5px 10px; border-radius: 6px;
      border: 1px solid #fca5a5; background: #fff1f2;
      color: #dc2626; font-size: 12px; font-weight: 500;
      cursor: pointer; transition: all 0.18s;
      i { font-size: 10px; }
      &:hover { background: #fecaca; }
    }

    .perfil-empty {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 10px;
      padding: 60px 0; color: #9ca3af;
      i { font-size: 36px; }
      span { font-size: 14px; }
    }

    /* ── Row tipo coloring ── */
    :host ::ng-deep .tabla-ev .row-exp-esc > td {
      background: #f0fdf4 !important;
      border-bottom-color: #bbf7d0 !important;
    }
    :host ::ng-deep .tabla-ev .row-exp-esc > td:first-child {
      box-shadow: inset 3px 0 0 #15803d;
    }
    :host ::ng-deep .tabla-ev .row-exp-sue > td {
      background: #eff6ff !important;
      border-bottom-color: #bfdbfe !important;
    }
    :host ::ng-deep .tabla-ev .row-exp-sue > td:first-child {
      box-shadow: inset 3px 0 0 #1d4ed8;
    }
    :host ::ng-deep .tabla-ev .row-exp-tray > td {
      background: #fdf4ff !important;
      border-bottom-color: #e9d5ff !important;
    }
    :host ::ng-deep .tabla-ev .row-exp-tray > td:first-child {
      box-shadow: inset 3px 0 0 #7c3aed;
    }

    /* ── Row detail buttons ── */
    .detalle-btns {
      display: flex; gap: 4px; align-items: center; flex-wrap: wrap;
    }

    .det-btn {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 8px; border-radius: 6px; border: 1px solid #e5e7eb;
      background: white; font-size: 11px; font-weight: 500;
      cursor: pointer; transition: all 0.15s; white-space: nowrap;
      i { font-size: 10px; }
    }

    .det-btn-esc {
      color: #15803d; border-color: #bbf7d0;
      &:hover, &.det-btn-active { background: #15803d; color: white; border-color: #15803d; }
    }
    .det-btn-sue {
      color: #1d4ed8; border-color: #bfdbfe;
      &:hover, &.det-btn-active { background: #1d4ed8; color: white; border-color: #1d4ed8; }
    }
    .det-btn-tray {
      color: #7c3aed; border-color: #e9d5ff;
      &:hover, &.det-btn-active { background: #7c3aed; color: white; border-color: #7c3aed; }
    }
    .det-btn-close {
      color: #dc2626; border-color: #fecaca; padding: 4px 6px;
      &:hover { background: #dc2626; color: white; border-color: #dc2626; }
    }

    .tipo-ooad-chip {
      background: #fef3c7; color: #92400e;
      padding: 2px 8px; border-radius: 12px;
      font-size: 11px; font-weight: 500; white-space: nowrap;
    }

    /* ── Detail expansion panels ── */
    .detail-exp-container {
      padding: 16px 28px 20px 24px;
      border-left: 4px solid #e5e7eb;
      background: #fafafa;
    }

    .detail-exp-esc {
      border-left-color: #15803d;
      background: linear-gradient(to right, #f0fdf4 0%, #fafafa 60%);
    }
    .detail-exp-sue {
      border-left-color: #1d4ed8;
      background: linear-gradient(to right, #eff6ff 0%, #fafafa 60%);
    }
    .tray-exp-container {
      border-left: 4px solid #7c3aed;
      background: linear-gradient(to right, #fdf4ff 0%, #fafafa 60%);
    }

    .detail-exp-label {
      display: flex; align-items: center; gap: 8px;
      font-size: 12px; font-weight: 700; color: #374151;
      margin-bottom: 16px;
      i { font-size: 14px; }
    }
    .detail-exp-esc .detail-exp-label i  { color: #15803d; }
    .detail-exp-sue .detail-exp-label i  { color: #1d4ed8; }

    .detail-exp-grid {
      display: flex; flex-wrap: wrap; gap: 0;
      border: 1px solid #e5e7eb; border-radius: 8px;
      overflow: hidden; background: white;
    }

    .detail-exp-item {
      display: flex; flex-direction: column; gap: 3px;
      flex: 1; min-width: 160px;
      padding: 12px 16px;
      border-right: 1px solid #f0f0f0;
      border-bottom: 1px solid #f0f0f0;
      &:last-child { border-right: none; }
    }

    .detail-exp-key {
      font-size: 10px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: 0.4px;
    }

    .detail-exp-val {
      font-size: 13px; font-weight: 600; color: #1f2937;
    }

    .detail-exp-sub {
      font-size: 11px; color: #6b7280; font-family: monospace;
    }

    /* ── Row expansion: horizontal timeline ── */
    :host ::ng-deep .tray-exp-row > td { padding: 0 !important; }

    .tray-exp-container {
      padding: 14px 24px 18px;
      background: #f8fafc;
      border-top: 2px solid #e5e7eb;
      border-bottom: 1px solid #e5e7eb;
    }

    .tray-exp-label {
      display: flex; align-items: center; gap: 8px;
      font-size: 12px; font-weight: 700; color: #374151;
      margin-bottom: 16px;
      i { font-size: 14px; color: #7c3aed; }
    }

    .tray-total-badge {
      background: #f0fdf4; color: #15803d;
      border: 1px solid #bbf7d0;
      padding: 1px 8px; border-radius: 8px;
      font-size: 10px; font-weight: 600;
      text-transform: none; letter-spacing: 0;
    }

    .tray-exp-timeline {
      display: flex; align-items: flex-start;
      overflow-x: auto; padding-bottom: 6px;
      scrollbar-width: thin; scrollbar-color: #d1d5db transparent;
      &::-webkit-scrollbar { height: 4px; }
      &::-webkit-scrollbar-track { background: transparent; }
      &::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
    }

    .tray-exp-item {
      display: flex; flex-direction: column; align-items: center;
      min-width: 150px; max-width: 180px;
      flex-shrink: 0;
    }

    .tray-exp-connector {
      display: flex; align-items: center; width: 100%; margin-bottom: 8px;
    }

    .tray-exp-line-left,
    .tray-exp-line-right {
      flex: 1; height: 2px; background: #d1d5db;
    }

    .tray-exp-line-left.invisible,
    .tray-exp-line-right.invisible { background: transparent; }

    .tray-exp-dot {
      width: 12px; height: 12px; border-radius: 50%;
      background: white; border: 2px solid #9ca3af;
      flex-shrink: 0; z-index: 1;
    }

    .tray-exp-dot.tray-exp-dot-current {
      background: #0aa16e; border-color: #0aa16e;
      box-shadow: 0 0 0 3px rgba(10,161,110,0.2);
    }

    .tray-exp-content {
      display: flex; flex-direction: column; align-items: center;
      gap: 2px; text-align: center; padding: 0 6px;
    }

    .tray-exp-fecha { font-size: 10px; color: #9ca3af; }

    .tray-exp-tipo {
      background: #eff6ff; color: #1d4ed8;
      padding: 1px 7px; border-radius: 8px;
      font-size: 9px; font-weight: 600;
    }

    .tray-exp-puesto {
      font-size: 11px; font-weight: 600; color: #1f2937;
      line-height: 1.3; margin-top: 2px;
    }

    .tray-exp-dept {
      font-size: 10px; color: #6b7280; line-height: 1.3;
    }

    .tray-exp-antiguedad {
      background: #f0fdf4; color: #15803d;
      border: 1px solid #bbf7d0;
      padding: 1px 6px; border-radius: 8px;
      font-size: 9px; font-weight: 600;
      margin-top: 2px;
    }

    /* ── Card sections ── */
    .card-seccion {
      width: 100%;
      margin-top: 10px;
      border-top: 1px solid #f0f0f0;
      padding-top: 8px;
    }

    .card-seccion-header {
      display: flex; align-items: center; gap: 5px;
      font-size: 10px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: 0.5px;
      margin-bottom: 8px;
      i { font-size: 11px; color: #0aa16e; }
    }

    .traj-total-badge {
      margin-left: auto;
      background: #f0fdf4; color: #15803d;
      border: 1px solid #bbf7d0;
      padding: 1px 6px; border-radius: 8px;
      font-size: 9px; font-weight: 700;
      text-transform: none; letter-spacing: 0;
    }

    .sin-dato-txt {
      font-size: 11px; color: #d1d5db; font-style: italic;
    }

    /* ── Timeline ── */
    .timeline {
      width: 100%;
      display: flex; flex-direction: column;
      padding-left: 4px;
    }

    .timeline-item {
      display: flex; align-items: flex-start; gap: 8px;
      position: relative;
      padding-bottom: 10px;
    }

    .timeline-item.timeline-last {
      padding-bottom: 0;
    }

    .timeline-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #d1fae5; border: 2px solid #0aa16e;
      flex-shrink: 0; margin-top: 3px;
      position: relative; z-index: 1;
    }

    .timeline-dot.timeline-dot-last {
      background: #0aa16e;
    }

    .timeline-line {
      position: absolute;
      left: 7px; top: 11px;
      width: 2px;
      bottom: 0;
      background: #e5e7eb;
    }

    .timeline-line.hidden {
      display: none;
    }

    .timeline-content {
      flex: 1; min-width: 0;
    }

    .timeline-header {
      display: flex; align-items: center; gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 2px;
    }

    .timeline-fecha {
      font-size: 10px; color: #9ca3af;
      white-space: nowrap;
    }

    .timeline-tipo {
      background: #eff6ff; color: #1d4ed8;
      padding: 1px 6px; border-radius: 8px;
      font-size: 9px; font-weight: 600;
      white-space: nowrap;
    }

    .timeline-puesto {
      font-size: 11px; font-weight: 600; color: #1f2937;
      line-height: 1.3; margin-bottom: 1px;
    }

    .timeline-dept {
      font-size: 10px; color: #6b7280; line-height: 1.3;
    }

    @media (max-width: 1400px) {
      :host ::ng-deep .perfil-carousel .p-carousel-item {
        flex: 0 0 33.333% !important; max-width: 33.333% !important;
      }
    }
    @media (max-width: 1100px) {
      .ev-content-grid { grid-template-columns: 1fr; }
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .perfil-filtros-bar { flex-direction: column; align-items: flex-start; }
      .perfil-filtros-meta { margin-left: 0; }
      :host ::ng-deep .perfil-carousel .p-carousel-item {
        flex: 0 0 33.333% !important; max-width: 33.333% !important;
      }
    }
    @media (max-width: 768px) {
      :host ::ng-deep .perfil-carousel .p-carousel-item {
        flex: 0 0 50% !important; max-width: 50% !important;
      }
    }
    @media (max-width: 480px) {
      :host ::ng-deep .perfil-carousel .p-carousel-item {
        flex: 0 0 100% !important; max-width: 100% !important;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {

  datos: any[] = [];
  ranking: any[] = [];
  cargando = true;

  datosSueldos: any[] = [];
  cargandoSueldos = false;
  datosTrayectoria: any[] = [];
  cargandoTrayectoria = false;
  trayectoriaMap = new Map<string, any[]>();

  // Tabla expandible
  expandedRowKeys: Record<string, boolean> = {};
  rowExpandTipo: Record<string, string> = {};

  detalleOpciones: Array<{label: string; value: string}> = [
    { label: 'Escolaridad',  value: 'escolaridad'  },
    { label: 'Sueldo',       value: 'sueldos'      },
    { label: 'Trayectoria',  value: 'trayectoria'  },
  ];

  isRowExpanded(matricula: string): boolean {
    return !!this.expandedRowKeys[matricula];
  }

  getRowTipo(matricula: string): string {
    return this.expandedRowKeys[matricula] ? (this.rowExpandTipo[matricula] || '') : '';
  }

  getFoto(matricula: string): string {
    return this.fotos[matricula] || '';
  }

  setRowDetalle(row: any, tipo: string): void {
    const mat = (row.matricula || '').toString();
    if (!tipo) {
      const keys = { ...this.expandedRowKeys };
      delete keys[mat];
      this.expandedRowKeys = keys;
      return;
    }
    this.rowExpandTipo = { ...this.rowExpandTipo, [mat]: tipo };
    this.expandedRowKeys = { ...this.expandedRowKeys, [mat]: true };
    if (tipo === 'trayectoria') this.cargarTrayectoriaSiNecesario();
    if (tipo === 'sueldos')     this.cargarSueldosSiNecesario();
  }

  toggleRowTipo(row: any, tipo: string): void {
    const mat = (row.matricula || '').toString();
    if (this.expandedRowKeys[mat] && this.rowExpandTipo[mat] === tipo) {
      const keys = { ...this.expandedRowKeys };
      delete keys[mat];
      this.expandedRowKeys = keys;
    } else {
      this.rowExpandTipo = { ...this.rowExpandTipo, [mat]: tipo };
      this.expandedRowKeys = { ...this.expandedRowKeys, [mat]: true };
      if (tipo === 'trayectoria') this.cargarTrayectoriaSiNecesario();
      if (tipo === 'sueldos')     this.cargarSueldosSiNecesario();
    }
  }

  datosTablaBase: any[] = [];

  carouselResponsive = [
    { breakpoint: '1400px', numVisible: 4, numScroll: 1 },
    { breakpoint: '1100px', numVisible: 3, numScroll: 1 },
    { breakpoint: '768px',  numVisible: 2, numScroll: 1 },
    { breakpoint: '480px',  numVisible: 1, numScroll: 1 }
  ];
  error = '';
  busqueda = '';
  filtroEscolaridad = '';
  fotos: Record<string, string> = {};

  totalCdis = 0;
  conLicenciatura = 0;
  conMaestria = 0;
  conDoctorado = 0;

  // Filtros pestaña Perfiles
  filtroPerfilEscolaridad = '';
  filtroPerfilSalario = '';
  busquedaPerfil = '';
  carouselVisible = true;

  rangosSalariales = [
    { label: 'Todos los sueldos',  value: '' },
    { label: 'Menos de $60,000',   value: 'lt60' },
    { label: '$60,000 – $65,000',  value: '60-65' },
    { label: '$65,000 – $70,000',  value: '65-70' },
    { label: '$70,000 – $75,000',  value: '70-75' },
    { label: '$75,000 – $80,000',  value: '75-80' },
    { label: 'Más de $80,000',     value: 'gt80' }
  ];


  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.api.getEscolaridadCdis().subscribe({
      next: (data) => {
        this.datos = data;
        this.calcularKpis();
        this.recalcularDatosConSueldos();
        this.cargando = false;
        this.cargarFotos(data.map((r: any) => r.matricula).filter(Boolean));
        this.cargarSueldosSiNecesario();
      },
      error: (err) => {
        this.error = 'Error al cargar datos. Verifica que el backend esté activo.';
        this.cargando = false;
        console.error(err);
      }
    });
  }

  private cargarFotos(matriculas: string[]): void {
    if (!matriculas.length) return;
    this.api.getFotosBatch(matriculas).subscribe({
      next: (data) => { this.fotos = data; },
      error: () => { /* fotos opcionales, no bloquear */ }
    });
  }

  get datosFiltrados(): any[] {
    let result = this.datos;

    if (this.filtroEscolaridad === 'licenciatura') {
      result = result.filter(r => r.des_licenciatura);
    } else if (this.filtroEscolaridad === 'maestria') {
      result = result.filter(r => r.des_programa_maestria);
    } else if (this.filtroEscolaridad === 'doctorado') {
      result = result.filter(r => r.des_programa_doctorado);
    }

    if (this.busqueda.trim()) {
      const term = this.busqueda.toLowerCase();
      result = result.filter(r =>
        (r.nombre || '').toLowerCase().includes(term) ||
        (r.matricula || '').toString().includes(term) ||
        (r.des_ooad || '').toLowerCase().includes(term)
      );
    }

    return result;
  }

  private calcularKpis(): void {
    this.totalCdis       = this.datos.length;
    this.conLicenciatura = this.datos.filter(r => r.des_licenciatura).length;
    this.conMaestria     = this.datos.filter(r => r.des_programa_maestria).length;
    this.conDoctorado    = this.datos.filter(r => r.des_programa_doctorado).length;
    this.calcularRanking();
  }

  private calcularPuntaje(r: any): number {
    // Scoring según base de conocimiento:
    // Doctorado  +4 (requiere cédula)
    // Maestría   +4 (requiere cédula)
    // Futuro: Especialidad +2, Diplomado +2, Cert. Nacional +2, Cert. Internacional +2
    return (r.cedula_doctorado ? 4 : 0) +
           (r.cedula_maestria  ? 4 : 0);
  }

  private calcularRanking(): void {
    const sorted = this.datos
      .map(r => ({ ...r, puntaje: this.calcularPuntaje(r) }))
      .sort((a, b) => b.puntaje - a.puntaje);

    let rank = 1;
    this.ranking = sorted.map((r, i) => {
      if (i > 0 && r.puntaje < sorted[i - 1].puntaje) rank = i + 1;
      return { ...r, rankPosition: rank };
    });
  }

  setFiltro(valor: string): void {
    this.filtroEscolaridad = this.filtroEscolaridad === valor ? '' : valor;
    this.recalcularTablaBase();
  }

  onTabChange(index: number): void {
    if (index === 2) {
      this.cargarSueldosSiNecesario();
      this.cargarTrayectoriaSiNecesario();
    }
  }

  private cargarTrayectoriaSiNecesario(): void {
    if (!this.datosTrayectoria.length && !this.cargandoTrayectoria) {
      this.cargandoTrayectoria = true;
      this.api.getTrayectoriaCdis().subscribe({
        next: (data) => {
          this.datosTrayectoria = data;
          this.cargandoTrayectoria = false;
          this.trayectoriaMap = new Map();
          for (const t of data) {
            const mat = (t.matricula || '').toString().trim();
            if (!this.trayectoriaMap.has(mat)) this.trayectoriaMap.set(mat, []);
            this.trayectoriaMap.get(mat)!.push(t);
          }
          this.recalcularDatosConSueldos();
        },
        error: () => { this.cargandoTrayectoria = false; }
      });
    }
  }

  private cargarSueldosSiNecesario(): void {
    if (!this.datosSueldos.length && !this.cargandoSueldos) {
      this.cargandoSueldos = true;
      this.api.getSueldosCdis().subscribe({
        next: (data) => {
          this.datosSueldos = data;
          this.cargandoSueldos = false;
          this.recalcularDatosConSueldos();
        },
        error: () => { this.cargandoSueldos = false; }
      });
    }
  }

  perfilesFiltrados: any[] = [];

  aplicarFiltros(): void {
    this.recalcularDatosConSueldos();

    let result = this.datosConSueldos;
    if (this.filtroPerfilEscolaridad === 'licenciatura') {
      result = result.filter(r => r.des_licenciatura);
    } else if (this.filtroPerfilEscolaridad === 'maestria') {
      result = result.filter(r => r.des_programa_maestria);
    } else if (this.filtroPerfilEscolaridad === 'doctorado') {
      result = result.filter(r => r.des_programa_doctorado);
    }
    if (this.busquedaPerfil.trim()) {
      const term = this.busquedaPerfil.toLowerCase();
      result = result.filter(r =>
        (r.nombre    || '').toLowerCase().includes(term) ||
        (r.matricula || '').toString().includes(term)
      );
    }
    if (this.filtroPerfilSalario) {
      result = result.filter(r => {
        const s = parseFloat(r.nuevo_sueldo_bruto_mens) || 0;
        switch (this.filtroPerfilSalario) {
          case 'lt60':  return s < 60000;
          case '60-65': return s >= 60000 && s < 65000;
          case '65-70': return s >= 65000 && s < 70000;
          case '70-75': return s >= 70000 && s < 75000;
          case '75-80': return s >= 75000 && s < 80000;
          case 'gt80':  return s >= 80000;
          default:      return true;
        }
      });
    }
    this.perfilesFiltrados = result;
  }

  setFiltroPerfilEscolaridad(valor: string): void {
    this.filtroPerfilEscolaridad = valor;
    this.aplicarFiltros();
  }

  get hayFiltrosPerfil(): boolean {
    return !!(this.filtroPerfilEscolaridad || this.filtroPerfilSalario || this.busquedaPerfil.trim());
  }

  limpiarFiltrosPerfil(): void {
    this.filtroPerfilEscolaridad = '';
    this.filtroPerfilSalario = '';
    this.busquedaPerfil = '';
    this.aplicarFiltros();
  }

  datosConSueldos: any[] = [];

  private recalcularDatosConSueldos(): void {
    const sueldoMap = new Map<string, any>();
    for (const s of this.datosSueldos) {
      sueldoMap.set((s.matricula || '').toString().trim(), s);
    }
    const trajMap = new Map<string, any>();
    for (const t of this.datosTrayectoria) {
      const mat = (t.matricula || '').toString().trim();
      const prev = trajMap.get(mat);
      if (!prev || (t.num_movimiento ?? 0) >= (prev.num_movimiento ?? 0)) {
        trajMap.set(mat, t);
      }
    }
    this.datosConSueldos = this.datos.map(d => {
      const mat = (d.matricula || '').toString().trim();
      const traj = trajMap.get(mat);
      return {
        ...d,
        ...(sueldoMap.get(mat) || {}),
        traj_antiguedad:    traj?.antiguedad                ?? null,
        traj_categoria:     traj?.des_categoria_trayectoria ?? null,
        traj_dept_actual:   traj?.des_departamento_nuevo    ?? null,
        traj_puesto_actual: traj?.des_puesto_nuevo          ?? null,
        traj_num_mov:       traj?.num_movimiento            ?? null,
      };
    });
    this.recalcularTablaBase();
    this.perfilesFiltrados = [...this.datosConSueldos];
  }

  recalcularTablaBase(): void {
    let result = this.datosConSueldos;
    if (this.filtroEscolaridad === 'licenciatura') {
      result = result.filter(r => r.des_licenciatura);
    } else if (this.filtroEscolaridad === 'maestria') {
      result = result.filter(r => r.des_programa_maestria);
    } else if (this.filtroEscolaridad === 'doctorado') {
      result = result.filter(r => r.des_programa_doctorado);
    }
    if (this.busqueda.trim()) {
      const term = this.busqueda.toLowerCase();
      result = result.filter(r =>
        (r.nombre    || '').toLowerCase().includes(term) ||
        (r.matricula || '').toString().includes(term) ||
        (r.des_ooad  || r.desc_ooad || '').toLowerCase().includes(term)
      );
    }
    this.datosTablaBase = result;
  }

  getMovimientos(matricula: string): any[] {
    return this.trayectoriaMap.get((matricula || '').toString().trim()) || [];
  }

  getAntiguedad(matricula: string): number | null {
    const movs = this.getMovimientos(matricula);
    if (!movs.length) return null;
    const val = movs[movs.length - 1].antiguedad;
    return val != null ? val : null;
  }

  formatNombre(nombre: string): string {
    if (!nombre) return '';
    return nombre.toUpperCase();
  }
}
