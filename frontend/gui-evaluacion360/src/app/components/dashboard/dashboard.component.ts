import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import ExcelJS from 'exceljs';
import { forkJoin } from 'rxjs';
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
                <button class="export-btn export-btn-excel" (click)="descargarExcel()" title="Descargar Excel">
                  <i class="pi pi-file-excel"></i> Excel
                </button>
                <button class="export-btn export-btn-pdf" (click)="descargarPDF()" title="Descargar PDF">
                  <i class="pi pi-file-pdf"></i> PDF
                </button>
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
                        <button class="det-btn det-btn-cal"
                          [class.det-btn-active]="getRowTipo(row.matricula) === 'calificaciones'"
                          (click)="setRowDetalle(row, 'calificaciones')">
                          <i class="pi pi-star"></i> Calificaciones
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
                            @if (getTrayInfo(row.matricula); as info) {
                              @if (info.anios_trayectoria != null) {
                                <span class="tray-info-badge tray-badge-tray">{{ info.anios_trayectoria }} año(s) trayectoria laboral</span>
                              }
                              @if (info.antiguedad_imss != null) {
                                <span class="tray-info-badge tray-badge-imss">{{ info.antiguedad_imss }} año(s) IMSS</span>
                              }
                              @if (info.total_anios_experiencia != null) {
                                <span class="tray-info-badge tray-badge-exp">{{ info.total_anios_experiencia }} año(s) total experiencia</span>
                              }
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
                                    @if (mov.des_tipo_movimiento) {
                                      <span class="tray-mov-badge">{{ mov.des_tipo_movimiento }}</span>
                                    }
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

                      @if (getRowTipo(row.matricula) === 'calificaciones') {
                        <div class="detail-exp-container detail-exp-cal">
                          <div class="detail-exp-label">
                            <i class="pi pi-star"></i>
                            <span>Calificaciones · {{ formatNombre(row.nombre) }}</span>
                            @if (getCalTotal(row.matricula) != null) {
                              <span [class]="getTotalClass(getCalTotal(row.matricula))" style="margin-left:8px">
                                Total: {{ getCalTotal(row.matricula) | number:'1.2-2' }}
                              </span>
                            }
                          </div>
                          @if (cargandoCal) {
                            <p-skeleton height="80px" borderRadius="8px"/>
                          } @else if (getCalTotal(row.matricula) != null) {
                            <div class="detail-exp-grid">
                              @for (rubro of getRubros(getCalRow(row.matricula)); track rubro.key) {
                                <div class="detail-exp-item">
                                  <span class="detail-exp-key">{{ rubro.label }}</span>
                                  <span [class]="getCalClass(rubro.val)" class="detail-exp-val">{{ rubro.val | number:'1.1-1' }}</span>
                                  <div class="cal-bar-bg">
                                    <div class="cal-bar-fill" [style.width.%]="rubro.val" [class]="getTotalBarClass(rubro.val)"></div>
                                  </div>
                                </div>
                              }
                              <div class="detail-exp-item">
                                <span class="detail-exp-key">TOTAL FINAL</span>
                                <span [class]="getTotalClass(getCalTotal(row.matricula))" class="detail-exp-val">{{ getCalTotal(row.matricula) | number:'1.2-2' }}</span>
                                <div class="cal-bar-bg">
                                  <div class="cal-bar-fill" [style.width.%]="getCalTotal(row.matricula)" [class]="getTotalBarClass(getCalTotal(row.matricula))"></div>
                                </div>
                              </div>
                            </div>
                          } @else {
                            <span class="sin-dato-txt">Sin calificaciones registradas</span>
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
                        </div>
                        @if (getTrayInfo(cdi.matricula); as info) {
                          <div class="tray-card-badges">
                            @if (info.anios_trayectoria != null) {
                              <span class="tray-info-badge tray-badge-tray">{{ info.anios_trayectoria }} a. trayectoria laboral</span>
                            }
                            @if (info.antiguedad_imss != null) {
                              <span class="tray-info-badge tray-badge-imss">{{ info.antiguedad_imss }} a. IMSS</span>
                            }
                            @if (info.total_anios_experiencia != null) {
                              <span class="tray-info-badge tray-badge-exp">{{ info.total_anios_experiencia }} a. total experiencia</span>
                            }
                          </div>
                        }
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

        <!-- ── Pestaña 4: Evaluaciones 360 ── -->
        <p-tabPanel>
          <ng-template pTemplate="header">
            <i class="pi pi-chart-bar" style="margin-right:6px"></i> Evaluaciones 360
          </ng-template>

          <div class="ev-card">
            <div class="ev-card-header">
              <i class="pi pi-chart-bar"></i>
              <span>Ranking · Evaluaciones 360°</span>
            </div>

            @if (cargandoEval) {
              <div style="padding: 16px;">
                @for (i of [1,2,3,4,5]; track i) {
                  <p-skeleton height="44px" styleClass="mb-2" borderRadius="6px"/>
                }
              </div>
            } @else if (!datosEvalResumen.length) {
              <div class="ev-error">
                <i class="pi pi-info-circle"></i>
                <span>Sin datos de evaluaciones para el período activo.</span>
              </div>
            } @else {
              <p-table
                [value]="datosEvalResumen"
                dataKey="matricula"
                [expandedRowKeys]="expandedEvalKeys"
                styleClass="tabla-ev"
                [rowHover]="true"
                [paginator]="true"
                [rows]="15"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="{first}-{last} de {totalRecords}"
                [scrollable]="true">

                <ng-template pTemplate="header">
                  <tr>
                    <th style="width:48px"></th>
                    <th style="width:60px; text-align:center">Pos.</th>
                    <th pSortableColumn="nombre" style="min-width:240px">Nombre <p-sortIcon field="nombre"/></th>
                    <th style="width:110px; min-width:110px">Matrícula</th>
                    <th pSortableColumn="ooad" style="min-width:130px">OOAD <p-sortIcon field="ooad"/></th>
                    <th style="min-width:110px">Tipo OOAD</th>
                    <th style="min-width:130px">Titular</th>
                    <th pSortableColumn="score_promedio" style="min-width:110px; text-align:center">Score <p-sortIcon field="score_promedio"/></th>
                    <th style="min-width:90px; text-align:center">Período</th>
                  </tr>
                </ng-template>

                <ng-template pTemplate="body" let-row let-i="rowIndex">
                  <tr>
                    <td style="width:48px">
                      <button class="det-btn det-btn-eval"
                        [class.det-btn-active]="expandedEvalKeys[row.matricula]"
                        (click)="toggleEvalRow(row.matricula)">
                        <i [class]="expandedEvalKeys[row.matricula] ? 'pi pi-chevron-up' : 'pi pi-chevron-down'"></i>
                      </button>
                    </td>
                    <td style="width:60px; text-align:center">
                      @if (row.posicion === 1) { <span class="medalla">🥇</span> }
                      @else if (row.posicion === 2) { <span class="medalla">🥈</span> }
                      @else if (row.posicion === 3) { <span class="medalla">🥉</span> }
                      @else { <span class="ranking-num">{{ row.posicion }}</span> }
                    </td>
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
                    <td><span class="ooad-chip">{{ row.ooad || '—' }}</span></td>
                    <td><span class="tipo-ooad-chip">{{ row.tipo_ooad || '—' }}</span></td>
                    <td><span class="escolaridad-nombre">{{ row.titular_encargado || '—' }}</span></td>
                    <td style="text-align:center">
                      <div style="display:flex; flex-direction:column; align-items:center; gap:2px">
                        <span [class]="getScoreClass(row.score_promedio)">{{ row.score_promedio | number:'1.2-2' }}</span>
                        <span style="font-size:9px; color:#6b7280; font-weight:500">{{ row.categoria }}</span>
                      </div>
                    </td>
                    <td style="text-align:center">
                      <span class="eval-periodo-badge">{{ row.periodo }}</span>
                    </td>
                  </tr>
                </ng-template>

                <ng-template pTemplate="rowexpansion" let-row>
                  <tr>
                    <td colspan="9" style="padding:0 !important">
                      <div class="eval-exp-container">

                        <!-- Por tipo evaluador -->
                        <div class="eval-exp-section">
                          <div class="eval-exp-section-title">
                            <i class="pi pi-users"></i> Por Tipo Evaluador
                          </div>
                          <div class="eval-tipos-grid">
                            @for (tipo of getEvalTipos(row.matricula); track tipo.tipo_evaluador) {
                              <div class="eval-tipo-card">
                                <span [class]="getScoreClass(tipo.score_tipo)" style="font-size:13px; font-weight:800; white-space:nowrap">
                                  {{ tipo.score_tipo | number:'1.1-1' }}
                                </span>
                                <div style="display:flex; flex-direction:column; gap:2px">
                                  <div class="eval-tipo-name">{{ tipo.tipo_evaluador }}</div>
                                  <div class="eval-tipo-meta">
                                    <span class="eval-peso-badge">Peso: {{ tipo.peso }}</span>
                                    <span class="eval-n-badge">Pond: {{ tipo.score_ponderado | number:'1.1-1' }}</span>
                                    <span class="eval-n-badge">Evals: {{ tipo.num_evaluaciones }}</span>
                                  </div>
                                </div>
                              </div>
                            }
                            @if (!getEvalTipos(row.matricula).length) {
                              <span class="sin-dato-txt">Sin detalle por tipo evaluador</span>
                            }
                          </div>
                        </div>

                        <!-- Por competencia -->
                        <div class="eval-exp-section">
                          <div class="eval-exp-section-title">
                            <i class="pi pi-list"></i> Por Competencia
                          </div>
                          @if (getEvalComps(row.matricula).length) {
                            <div class="detail-exp-grid">
                              @for (comp of getEvalComps(row.matricula); track comp.competencia) {
                                <div class="detail-exp-item">
                                  <span class="detail-exp-key">{{ comp.competencia }}</span>
                                  <span [class]="getScoreClass(comp.score_competencia)" class="detail-exp-val">
                                    {{ comp.score_competencia | number:'1.0-0' }}
                                  </span>
                                  <div class="cal-bar-bg">
                                    <div class="cal-bar-fill" [style.width.%]="comp.score_competencia" [class]="getTotalBarClass(comp.score_competencia)"></div>
                                  </div>
                                </div>
                              }
                            </div>
                          } @else {
                            <span class="sin-dato-txt">Sin detalle por competencia</span>
                          }
                        </div>

                      </div>
                    </td>
                  </tr>
                </ng-template>

                <ng-template pTemplate="emptymessage">
                  <tr><td colspan="9" style="text-align:center; padding: 32px; color:#9ca3af;">Sin resultados</td></tr>
                </ng-template>
              </p-table>
            }
          </div>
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
    .det-btn-cal {
      color: #7c3aed; border-color: #ddd6fe;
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
    :host ::ng-deep .tabla-ev { table-layout: fixed; }
    :host ::ng-deep .tabla-ev .p-datatable-tbody > tr > td[colspan] {
      overflow: hidden; max-width: 0;
    }
    :host ::ng-deep .tabla-ev .p-datatable-tbody > tr > td[colspan] > * {
      width: 100%; box-sizing: border-box;
    }

    .tray-exp-container {
      padding: 14px 24px 18px;
      background: #f8fafc;
      border-top: 2px solid #e5e7eb;
      border-bottom: 1px solid #e5e7eb;
      max-width: calc(100vw - 80px);
      box-sizing: border-box;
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
      overflow-x: auto; padding-bottom: 8px;
      max-width: 100%;
      scrollbar-width: thin; scrollbar-color: #9ca3af #f3f4f6;
      &::-webkit-scrollbar { height: 6px; }
      &::-webkit-scrollbar-track { background: #f3f4f6; border-radius: 4px; }
      &::-webkit-scrollbar-thumb { background: #9ca3af; border-radius: 4px; }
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

    .tray-mov-badge {
      background: #f1f5f9; color: #64748b;
      border: 1px solid #e2e8f0;
      padding: 1px 6px; border-radius: 6px;
      font-size: 8px; font-weight: 600;
      letter-spacing: 0.3px; text-transform: uppercase;
      white-space: nowrap;
    }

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

    .tray-info-badge {
      padding: 1px 8px; border-radius: 8px;
      font-size: 9px; font-weight: 600;
      border: 1px solid; white-space: nowrap;
      margin-left: 4px;
    }
    .tray-badge-tray { background: #f0fdf4; color: #15803d; border-color: #bbf7d0; }
    .tray-badge-imss { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .tray-badge-exp  { background: #fdf4ff; color: #7c3aed; border-color: #e9d5ff; }

    .tray-card-badges {
      display: flex; flex-wrap: wrap; gap: 4px;
      margin-bottom: 6px;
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

    /* ── Panel calificaciones en expansión ── */
    .detail-exp-cal {
      border-left-color: #7c3aed;
      background: linear-gradient(to right, #fdf4ff 0%, #fafafa 60%);
    }
    .detail-exp-cal .detail-exp-label i { color: #7c3aed; }

    .cal-bar-bg {
      width: 100%; height: 7px; background: #f3f4f6;
      border-radius: 4px; overflow: hidden; margin-top: 2px;
    }
    .cal-bar-fill { height: 100%; border-radius: 4px; transition: width 0.4s; }

    /* ── Calificaciones ── */
    .cal-leyenda {
      display: flex; gap: 16px; align-items: center;
      padding: 10px 20px; border-bottom: 1px solid #f0f0f0;
      background: #fafafa; flex-wrap: wrap;
    }
    .cal-ley-item { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #6b7280; }
    .cal-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .cal-dot-a { background: #15803d; }
    .cal-dot-b { background: #0aa16e; }
    .cal-dot-c { background: #f59e0b; }
    .cal-dot-d { background: #dc2626; }

    .th-rubro {
      text-align: center !important;
      background: #f4f7fc !important;
    }
    .th-total {
      text-align: center !important;
      background: #13322b !important;
      color: white !important;
    }
    :host ::ng-deep .tabla-cal .p-datatable-thead > tr > th.th-total {
      background: #13322b !important; color: white !important;
    }

    .td-rubro { text-align: center !important; }
    .td-total { min-width: 110px; }

    .cal-badge {
      display: inline-block;
      padding: 3px 10px; border-radius: 20px;
      font-size: 12px; font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .cal-a { background: #dcfce7; color: #15803d; }
    .cal-b { background: #d1fae5; color: #0aa16e; }
    .cal-c { background: #fef3c7; color: #b45309; }
    .cal-d { background: #fee2e2; color: #dc2626; }

    .total-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .total-badge {
      display: inline-block;
      padding: 4px 12px; border-radius: 20px;
      font-size: 13px; font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
    .total-a { background: #13322b; color: white; }
    .total-b { background: #0aa16e; color: white; }
    .total-c { background: #f59e0b; color: white; }
    .total-d { background: #dc2626; color: white; }

    .total-bar-bg {
      width: 80px; height: 5px; background: #e5e7eb; border-radius: 4px; overflow: hidden;
    }
    .total-bar-fill { height: 100%; border-radius: 4px; transition: width 0.4s; }
    .bar-a { background: #15803d; }
    .bar-b { background: #0aa16e; }
    .bar-c { background: #f59e0b; }
    .bar-d { background: #dc2626; }

    /* Export buttons */
    .export-btn {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 5px 12px; border-radius: 6px;
      font-size: 12px; font-weight: 600;
      cursor: pointer; border: 1px solid;
      transition: all 0.18s; white-space: nowrap;
      i { font-size: 13px; }
    }
    .export-btn-excel {
      background: #f0fdf4; color: #15803d; border-color: #bbf7d0;
      &:hover { background: #15803d; color: white; border-color: #15803d; }
    }
    .export-btn-pdf {
      background: #fff1f2; color: #dc2626; border-color: #fecaca;
      &:hover { background: #dc2626; color: white; border-color: #dc2626; }
    }

    @media print {
      .ev-header, .kpi-grid, .ev-tabs .p-tabview-nav,
      .ev-card-header-actions, .detalle-btns,
      .p-paginator { display: none !important; }
      .ev-container { padding: 0; background: white; }
      .ev-card { border: none; box-shadow: none; }
      :host ::ng-deep .tabla-ev .p-datatable-tbody > tr > td[colspan] { display: none !important; }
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

    /* ── Evaluaciones 360 ── */
    .eval-exp-container {
      padding: 16px 24px 20px;
      background: #f8fafc;
      border-top: 2px solid #e5e7eb;
      display: flex; gap: 32px; flex-wrap: wrap;
      box-sizing: border-box; width: 100%;
    }

    .eval-exp-section {
      flex: 1; min-width: 280px;
    }

    .eval-exp-section-title {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 700; color: #374151;
      text-transform: uppercase; letter-spacing: 0.4px;
      margin-bottom: 12px;
      i { font-size: 12px; color: #0aa16e; }
    }

    .eval-tipos-grid {
      display: flex; gap: 12px; flex-wrap: wrap;
    }

    .eval-tipo-card {
      background: white; border: 1px solid #e5e7eb;
      border-radius: 8px; padding: 6px 12px;
      display: flex; align-items: center; gap: 10px;
      flex-shrink: 0;
      box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }

    .eval-tipo-name {
      font-size: 11px; font-weight: 600; color: #374151;
      max-width: 120px; line-height: 1.3;
    }

    .eval-tipo-meta {
      display: flex; gap: 4px; flex-wrap: wrap;
    }

    .eval-peso-badge {
      background: #eff6ff; color: #1d4ed8;
      padding: 1px 6px; border-radius: 6px;
      font-size: 10px; font-weight: 600;
    }

    .eval-n-badge {
      background: #f3f4f6; color: #6b7280;
      padding: 1px 6px; border-radius: 6px;
      font-size: 10px; font-weight: 600;
    }

    .eval-periodo-badge {
      background: #f0fdf4; color: #15803d;
      border: 1px solid #bbf7d0;
      padding: 2px 8px; border-radius: 12px;
      font-size: 11px; font-weight: 600; white-space: nowrap;
    }

    .det-btn-eval {
      color: #0aa16e; border-color: #a7f3d0;
      &:hover, &.det-btn-active { background: #0aa16e; color: white; border-color: #0aa16e; }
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
        this.cargarCalificaciones();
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
    if (index === 3) {
      this.cargarEvaluaciones();
    }
  }

  private cargarCalificaciones(): void {
    if (this.datosCalificaciones.length || this.cargandoCal) return;
    this.cargandoCal = true;
    this.api.getCalificaciones().subscribe({
      next: (data) => {
        this.datosCalificaciones = data;
        this.calificacionesMap = new Map(
          data.map((r: any) => [(r.matricula || '').toString().trim(), r])
        );
        this.cargandoCal = false;
      },
      error: () => { this.cargandoCal = false; }
    });
  }

  getCalRow(matricula: string): any {
    return this.calificacionesMap.get((matricula || '').toString().trim()) || null;
  }

  getCalTotal(matricula: string): number | null {
    const r = this.getCalRow(matricula);
    return r ? r.total : null;
  }

  getRubros(cal: any): Array<{key: string; label: string; val: number}> {
    return [
      { key: 'soft_skills',  label: 'Soft Skills',  val: cal.soft_skills  },
      { key: 'gasto',        label: 'Gasto',         val: cal.gasto        },
      { key: 'ups',          label: 'UPS',            val: cal.ups          },
      { key: 'pnaec',        label: 'PNAEC',          val: cal.pnaec        },
      { key: 'mst',          label: 'MST',            val: cal.mst          },
      { key: 'supervision',  label: 'Supervisión',    val: cal.supervision  },
      { key: 'remediacion',  label: 'Remediación',    val: cal.remediacion  },
    ];
  }

  getCalClass(val: number): string {
    if (val == null) return 'cal-badge cal-d';
    if (val >= 90)   return 'cal-badge cal-a';
    if (val >= 75)   return 'cal-badge cal-b';
    if (val >= 60)   return 'cal-badge cal-c';
    return 'cal-badge cal-d';
  }

  getTotalClass(val: number | null): string {
    if (val == null) return 'total-badge total-d';
    if (val >= 90)   return 'total-badge total-a';
    if (val >= 75)   return 'total-badge total-b';
    if (val >= 60)   return 'total-badge total-c';
    return 'total-badge total-d';
  }

  getTotalBarClass(val: number | null): string {
    if (val == null) return 'bar-d';
    if (val >= 90)   return 'bar-a';
    if (val >= 75)   return 'bar-b';
    if (val >= 60)   return 'bar-c';
    return 'bar-d';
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

  // Calificaciones
  datosCalificaciones: any[]  = [];
  calificacionesMap = new Map<string, any>();
  cargandoCal  = false;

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

  getTrayInfo(matricula: string): { anios_trayectoria: any, antiguedad_imss: any, total_anios_experiencia: any } | null {
    const movs = this.getMovimientos(matricula);
    if (!movs.length) return null;
    const last = movs[movs.length - 1];
    return {
      anios_trayectoria:       last.anios_trayectoria       ?? null,
      antiguedad_imss:         last.antiguedad               ?? null,
      total_anios_experiencia: last.total_anios_experiencia ?? null,
    };
  }

  formatNombre(nombre: string): string {
    if (!nombre) return '';
    return nombre.toUpperCase();
  }

  async descargarExcel(): Promise<void> {
    // Asegurar que trayectoria y calificaciones estén cargadas antes de exportar
    await Promise.all([
      this.datosTrayectoria.length ? Promise.resolve() : new Promise<void>(resolve => {
        if (this.cargandoTrayectoria) {
          const check = setInterval(() => { if (!this.cargandoTrayectoria) { clearInterval(check); resolve(); } }, 200);
        } else {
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
              resolve();
            },
            error: () => { this.cargandoTrayectoria = false; resolve(); }
          });
        }
      }),
      this.datosCalificaciones.length ? Promise.resolve() : new Promise<void>(resolve => {
        if (this.cargandoCal) {
          const check = setInterval(() => { if (!this.cargandoCal) { clearInterval(check); resolve(); } }, 200);
        } else {
          this.cargarCalificaciones();
          const check = setInterval(() => { if (!this.cargandoCal) { clearInterval(check); resolve(); } }, 200);
        }
      }),
    ]);

    const workbook  = new ExcelJS.Workbook();
    workbook.creator = 'Evaluacion360 IMSS';
    const sheet = workbook.addWorksheet('CDIs Información General', {
      views: [{ state: 'frozen', ySplit: 2 }]
    });

    // ── Paleta ──────────────────────────────────────────────────────
    const VERDE_OSC  = '13322B';
    const VERDE_MED  = '0AA16E';
    const VERDE_LIGHT= 'F0FDF4';
    const AZUL_LIGHT = 'EFF6FF';
    const AZUL_TEXT  = '1D4ED8';
    const AMARILLO_BG= 'FEF3C7';
    const AMARILLO_TX= '92400E';
    const GRIS_BG    = 'F4F7FC';
    const GRIS_BDR   = 'E5E7EB';
    const VERDE_POS  = '15803D';
    const MORADO_BG  = 'EDE9FE';
    const MORADO_TX  = '6D28D9';

    // ── Grupos de columnas ──────────────────────────────────────────
    const cols: Array<{
      key: string; header: string; width: number;
      group: 'general' | 'escolaridad' | 'sueldo' | 'trayectoria' | 'calificaciones';
      numFmt?: string;
    }> = [
      { key: 'nombre',                       header: 'Nombre',                    width: 36, group: 'general' },
      { key: 'matricula',                    header: 'Matrícula',                 width: 14, group: 'general' },
      { key: 'des_ooad',                     header: 'OOAD',                      width: 22, group: 'general' },
      { key: 'tipo_ooad',                    header: 'Tipo OOAD',                 width: 16, group: 'general' },
      { key: 'titular_encargado',            header: 'Titular / Encargado',       width: 18, group: 'general' },
      { key: 'des_licenciatura',             header: 'Licenciatura',              width: 30, group: 'escolaridad' },
      { key: 'cedula_licenciatura',          header: 'Cédula Lic.',               width: 16, group: 'escolaridad' },
      { key: 'des_programa_maestria',        header: 'Maestría',                  width: 30, group: 'escolaridad' },
      { key: 'cedula_maestria',              header: 'Cédula Mtra.',              width: 16, group: 'escolaridad' },
      { key: 'des_programa_doctorado',       header: 'Doctorado',                 width: 30, group: 'escolaridad' },
      { key: 'cedula_doctorado',             header: 'Cédula Doc.',               width: 16, group: 'escolaridad' },
      { key: 'desc_puesto',                  header: 'Puesto',                    width: 28, group: 'sueldo' },
      { key: 'nivel_actual',                 header: 'Nivel Actual',              width: 14, group: 'sueldo' },
      { key: 'total_percepciones_mayo_bruto',header: 'Total Percepciones Mayo',   width: 22, group: 'sueldo', numFmt: '"$"#,##0.00' },
      { key: 'nuevo_nivel',                  header: 'Nuevo Nivel',               width: 14, group: 'sueldo' },
      { key: 'nuevo_sueldo_bruto_mens',      header: 'Nuevo Sueldo Bruto',        width: 20, group: 'sueldo', numFmt: '"$"#,##0.00' },
      { key: 'diferencia',                   header: 'Diferencia',                width: 16, group: 'sueldo', numFmt: '"$"#,##0.00' },
      { key: 'pct_incremento',               header: '% Incremento',              width: 14, group: 'sueldo', numFmt: '0.0"%"' },
      { key: 'tray_anios_trayectoria',       header: 'Años Trayectoria',          width: 16, group: 'trayectoria', numFmt: '0.0' },
      { key: 'tray_antiguedad_imss',         header: 'Antigüedad IMSS',           width: 16, group: 'trayectoria', numFmt: '0.0' },
      { key: 'tray_total_experiencia',       header: 'Total Años Experiencia',    width: 20, group: 'trayectoria', numFmt: '0.0' },
      { key: 'cal_soft_skills',              header: 'Soft Skills',               width: 13, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_gasto',                    header: 'Gasto',                     width: 12, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_ups',                      header: 'UPS',                       width: 10, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_pnaec',                    header: 'PNAEC',                     width: 12, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_mst',                      header: 'MST',                       width: 10, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_supervision',              header: 'Supervisión',               width: 14, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_remediacion',              header: 'Remediación',               width: 14, group: 'calificaciones', numFmt: '0.00' },
      { key: 'cal_total',                    header: 'Cal. Total',                width: 13, group: 'calificaciones', numFmt: '0.00' },
    ];

    sheet.columns = cols.map(c => ({ key: c.key, width: c.width }));

    // ── Fila 1: título del reporte ──────────────────────────────────
    const titleRow = sheet.addRow([`PROCESO DE EVALUACIÓN CDIs — Escolaridad · Coordinadores de Informática · DIDT`]);
    sheet.mergeCells(1, 1, 1, cols.length);
    titleRow.height = 28;
    titleRow.getCell(1).style = {
      font:      { bold: true, size: 13, color: { argb: 'FF' + VERDE_OSC } },
      fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } },
      alignment: { vertical: 'middle', horizontal: 'left' },
    };

    // ── Fila 2: encabezados de grupo ────────────────────────────────
    const groupRow = sheet.addRow(
      cols.map(c =>
        c.group === 'general'        ? 'DATOS GENERALES' :
        c.group === 'escolaridad'    ? 'ESCOLARIDAD'      :
        c.group === 'sueldo'         ? 'SUELDO'           :
        c.group === 'trayectoria'    ? 'TRAYECTORIA'      : 'CALIFICACIONES'
      )
    );
    groupRow.height = 18;
    cols.forEach((c, i) => {
      const cell = groupRow.getCell(i + 1);
      const bg   = c.group === 'general'     ? GRIS_BG     :
                   c.group === 'escolaridad'  ? VERDE_LIGHT  :
                   c.group === 'sueldo'       ? AZUL_LIGHT   :
                   c.group === 'trayectoria'  ? 'FDF4FF'     : 'FEF9C3';
      const tx   = c.group === 'general'     ? '374957'    :
                   c.group === 'escolaridad'  ? VERDE_POS    :
                   c.group === 'sueldo'       ? AZUL_TEXT    :
                   c.group === 'trayectoria'  ? '7C3AED'     : '92400E';
      cell.style = {
        font:      { bold: true, size: 9, color: { argb: 'FF' + tx } },
        fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bg } },
        alignment: { vertical: 'middle', horizontal: 'center' },
        border:    { bottom: { style: 'thin', color: { argb: 'FF' + GRIS_BDR } } },
      };
    });

    // ── Fila 3: encabezados de columna ──────────────────────────────
    const headerRow = sheet.addRow(cols.map(c => c.header));
    headerRow.height = 22;
    cols.forEach((c, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.style = {
        font:      { bold: true, size: 10, color: { argb: 'FFFFFFFF' } },
        fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + VERDE_OSC } },
        alignment: { vertical: 'middle', horizontal: 'center', wrapText: false },
        border: {
          top:    { style: 'thin', color: { argb: 'FF' + VERDE_MED } },
          bottom: { style: 'thin', color: { argb: 'FF' + VERDE_MED } },
          left:   { style: 'thin', color: { argb: 'FF334155' } },
          right:  { style: 'thin', color: { argb: 'FF334155' } },
        },
      };
    });

    // ── Filas de datos ──────────────────────────────────────────────
    this.datosTablaBase.forEach((r, idx) => {
      const isEven  = idx % 2 === 0;
      const tray    = this.getTrayInfo(r.matricula);
      const cal     = this.getCalRow(r.matricula);
      const row = sheet.addRow(
        cols.map(c => {
          if (c.key === 'nombre')   return this.formatNombre(r.nombre);
          if (c.key === 'des_ooad') return r.des_ooad || r.desc_ooad || '';
          // Trayectoria
          if (c.key === 'tray_anios_trayectoria') return tray?.anios_trayectoria   ?? '';
          if (c.key === 'tray_antiguedad_imss')   return tray?.antiguedad_imss     ?? '';
          if (c.key === 'tray_total_experiencia') return tray?.total_anios_experiencia ?? '';
          // Calificaciones
          if (c.key === 'cal_soft_skills')  return cal?.soft_skills  ?? '';
          if (c.key === 'cal_gasto')        return cal?.gasto        ?? '';
          if (c.key === 'cal_ups')          return cal?.ups          ?? '';
          if (c.key === 'cal_pnaec')        return cal?.pnaec        ?? '';
          if (c.key === 'cal_mst')          return cal?.mst          ?? '';
          if (c.key === 'cal_supervision')  return cal?.supervision  ?? '';
          if (c.key === 'cal_remediacion')  return cal?.remediacion  ?? '';
          if (c.key === 'cal_total')        return cal?.total        ?? '';
          return r[c.key] ?? '';
        })
      );
      row.height = 20;

      cols.forEach((c, i) => {
        const cell = row.getCell(i + 1);

        // Fondo base por grupo + alternado
        let bg = isEven ? 'FFFFFFFF' : 'FFF9FAFB';
        if (c.group === 'escolaridad') bg = isEven ? 'FFF0FDF4' : 'FFE6F9EE';
        if (c.group === 'sueldo')      bg = isEven ? 'FFEFF6FF' : 'FFE3EEFF';

        const border: Partial<ExcelJS.Borders> = {
          top:    { style: 'hair', color: { argb: 'FFE5E7EB' } },
          bottom: { style: 'hair', color: { argb: 'FFE5E7EB' } },
          left:   { style: 'hair', color: { argb: 'FFE5E7EB' } },
          right:  { style: 'hair', color: { argb: 'FFE5E7EB' } },
        };

        // Estilo base
        cell.style = {
          fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } },
          border,
          alignment: { vertical: 'middle', wrapText: false },
          font:      { size: 10, color: { argb: 'FF1F2937' } },
        };

        // Nombre: bold
        if (c.key === 'nombre') {
          cell.font = { bold: true, size: 10, color: { argb: 'FF1F2937' } };
        }
        // Matrícula: monospace-ish, gris
        if (c.key === 'matricula') {
          cell.font = { size: 10, color: { argb: 'FF6B7280' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // OOAD: text azul
        if (c.key === 'des_ooad') {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + AZUL_TEXT } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // Tipo OOAD: texto amarillo/café
        if (c.key === 'tipo_ooad') {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + AMARILLO_TX } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + AMARILLO_BG } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // Cédulas: gris monospace
        if (c.key.startsWith('cedula_')) {
          cell.font = { size: 9, color: { argb: 'FF6B7280' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // Escolaridad vacía: dash gris claro
        if (['des_licenciatura','des_programa_maestria','des_programa_doctorado'].includes(c.key) && !r[c.key]) {
          cell.font = { size: 10, color: { argb: 'FFD1D5DB' } };
        }
        // Doctorado con valor: morado
        if (c.key === 'des_programa_doctorado' && r[c.key]) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + MORADO_TX } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + MORADO_BG } };
        }
        // Maestría con valor: azul
        if (c.key === 'des_programa_maestria' && r[c.key]) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + AZUL_TEXT } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
        }
        // Licenciatura con valor: verde
        if (c.key === 'des_licenciatura' && r[c.key]) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + VERDE_POS } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        }
        // Trayectoria: fondo morado claro, texto centrado
        if (c.group === 'trayectoria') {
          const trayBg = isEven ? 'FFFDF4FF' : 'FFF5E9FF';
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: trayBg } };
          cell.font = { bold: true, size: 10, color: { argb: 'FF7C3AED' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // Calificaciones: color según rango
        if (c.group === 'calificaciones') {
          const val = parseFloat(cell.value as string) || 0;
          const calBg = val >= 90 ? 'FFDCFCE7' : val >= 75 ? 'FFD1FAE5' : val >= 60 ? 'FFFEF3C7' : 'FFFEE2E2';
          const calTx = val >= 90 ? 'FF15803D' : val >= 75 ? 'FF0AA16E' : val >= 60 ? 'FFB45309' : 'FFDC2626';
          if (cell.value !== '') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: calBg } };
            cell.font = { bold: c.key === 'cal_total', size: 10, color: { argb: calTx } };
          }
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        }
        // Moneda: alinear derecha + formato
        if (c.numFmt) {
          cell.numFmt = c.numFmt;
          if (c.group === 'sueldo') cell.alignment = { vertical: 'middle', horizontal: 'right' };
        }
        // Diferencia e incremento: verde
        if ((c.key === 'diferencia' || c.key === 'pct_incremento') && r[c.key]) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + VERDE_POS } };
        }
        // Nuevo sueldo: verde oscuro bold
        if (c.key === 'nuevo_sueldo_bruto_mens' && r[c.key]) {
          cell.font = { bold: true, size: 10, color: { argb: 'FF' + VERDE_POS } };
        }
      });
    });

    // ── Autofilter en fila de encabezados ───────────────────────────
    sheet.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cols.length } };

    // ── Descargar ───────────────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    const blob   = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement('a');
    a.href       = url;
    a.download   = `CDIs_Evaluacion360_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  descargarPDF(): void {
    window.print();
  }

  // ── Evaluaciones 360 ───────────────────────────────────────────────
  datosEvalResumen: any[] = [];
  evalTipoMap = new Map<string, any[]>();
  evalCompMap = new Map<string, any[]>();
  cargandoEval = false;
  expandedEvalKeys: Record<string, boolean> = {};

  private cargarEvaluaciones(): void {
    if (this.datosEvalResumen.length || this.cargandoEval) return;
    this.cargandoEval = true;

    let pendientes = 3;
    const done = () => { if (--pendientes === 0) this.cargandoEval = false; };

    this.api.getEvaluacionesResumen().subscribe({
      next: (data) => { this.datosEvalResumen = data; done(); },
      error: (e) => { console.error('eval/resumen:', e); done(); }
    });

    this.api.getEvaluacionesPorTipo().subscribe({
      next: (data) => {
        this.evalTipoMap = new Map();
        for (const t of data) {
          const mat = (t.matricula || '').toString().trim();
          if (!this.evalTipoMap.has(mat)) this.evalTipoMap.set(mat, []);
          this.evalTipoMap.get(mat)!.push(t);
        }
        done();
      },
      error: (e) => { console.error('eval/por-tipo:', e); done(); }
    });

    this.api.getEvaluacionesPorCompetencia().subscribe({
      next: (data) => {
        this.evalCompMap = new Map();
        for (const c of data) {
          const mat = (c.matricula || '').toString().trim();
          if (!this.evalCompMap.has(mat)) this.evalCompMap.set(mat, []);
          this.evalCompMap.get(mat)!.push(c);
        }
        done();
      },
      error: (e) => { console.error('eval/por-competencia:', e); done(); }
    });
  }

  toggleEvalRow(matricula: string): void {
    const keys = { ...this.expandedEvalKeys };
    if (keys[matricula]) {
      delete keys[matricula];
    } else {
      keys[matricula] = true;
    }
    this.expandedEvalKeys = keys;
  }

  getEvalTipos(matricula: string): any[] {
    return this.evalTipoMap.get((matricula || '').toString().trim()) || [];
  }

  getEvalComps(matricula: string): any[] {
    return this.evalCompMap.get((matricula || '').toString().trim()) || [];
  }

  getScoreClass(val: number): string {
    if (val == null) return 'cal-badge cal-d';
    if (val >= 90)   return 'cal-badge cal-a';
    if (val >= 80)   return 'cal-badge cal-b';
    if (val >= 70)   return 'cal-badge cal-c';
    return 'cal-badge cal-d';
  }

  getCategoria(val: number): string {
    if (val == null) return 'Área de oportunidad';
    if (val >= 90)   return 'Sobresaliente';
    if (val >= 80)   return 'Muy Bueno';
    if (val >= 70)   return 'Bueno';
    if (val >= 60)   return 'Regular';
    return 'Área de oportunidad';
  }
}
