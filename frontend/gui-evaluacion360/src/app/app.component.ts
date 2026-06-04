import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet
  ],
  template: `
    <div class="app-layout">

      <!-- Header Institucional -->
      <header class="header-at">
        <!-- Barra gobierno (guinda) -->
        <div class="header-footer">
          <div class="goberment">
            <img src="assets/Goverment.png" alt="Gobierno de México" class="escudo-img">
          </div>
          <div class="option">
            <a href="#" class="header-link">Trámites</a>
            <a href="#" class="header-link">Gobierno</a>
            <i class="pi pi-search header-search-icon"></i>
          </div>
        </div>

        <!-- Barra usuario -->
        <div class="header-user-bar">
            <div class="header-left">
              <div class="header-brand">
                <img src="assets/IMSS.png" alt="IMSS" class="logo-imss-header">
                <span class="brand-title">IMSS</span>
                <span class="brand-divider">|</span>
                <span class="badge-ev">360</span>
                <span class="brand-subtitle">Evaluación 360° — Coordinadores de Informática</span>
              </div>
            </div>
            <div class="header-right">
            </div>
          </div>
      </header>

      <!-- Contenido principal -->
      <div class="app-container">
        <div class="app-main">
          <main class="app-content">
            <router-outlet></router-outlet>
          </main>
        </div>
      </div>

      <!-- Footer Institucional -->
      <footer class="footer-at">
        <div class="footer-content">
          <img src="assets/IMSS.png" alt="IMSS" class="footer-logo">
          <div class="footer-text">
            <span class="footer-title">INSTITUTO MEXICANO DEL SEGURO SOCIAL</span>
            <span class="footer-subtitle">SEGURIDAD Y SOLIDARIDAD SOCIAL</span>
          </div>
        </div>
      </footer>

    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }

    .app-container {
      display: flex;
      flex: 1;
    }

    .app-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    /* ===== Header ===== */
    .header-at {
      position: relative;
      width: 100%;
    }

    .header-footer {
      background-color: var(--header-gob-bg);
      height: 62px;
      padding: 20px 30px;
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      filter: drop-shadow(0px 0px 13px rgba(1,1,1,0.1));
    }

    .goberment {
      display: flex;
      align-items: center;
      .escudo-img { height: 22px; width: auto; }
    }

    .option {
      display: flex;
      align-items: center;
      gap: 20px;
      .header-link {
        color: #ffffff;
        font-size: 14px;
        font-family: var(--font-family-noto);
        text-decoration: none;
        &:hover { text-decoration: underline; }
      }
      .header-search-icon { color: #ffffff; font-size: 15px; cursor: pointer; }
    }

    .header-user-bar {
      background-color: var(--header-user-bg);
      height: 54px;
      padding: 8px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .header-brand {
      display: flex;
      align-items: center;
      gap: 8px;

      .logo-imss-header { height: 38px; width: auto; }

      .brand-title {
        color: var(--primary);
        font-size: 20px;
        font-family: var(--font-family-noto);
        font-weight: 700;
      }

      .brand-divider { color: #ccc; font-size: 22px; font-weight: 300; margin: 0 2px; }

      .badge-ev {
        background-color: var(--secondary);
        color: #ffffff;
        width: 32px;
        height: 25px;
        border-radius: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-family: 'Readex Pro', sans-serif;
        font-weight: 600;
      }

      .brand-subtitle {
        color: var(--header-text-dark);
        font-size: 16px;
        font-family: var(--font-family-noto);
        font-weight: 400;
      }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .logout-btn-header {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      transition: all 0.2s ease;

      i { color: var(--secondary); font-size: 18px; }
      &:hover { background: #ffebee; i { color: #d32f2f; } }
    }

    /* ===== Contenido ===== */
    .app-content {
      flex: 1;
      padding: 0;
      background: #f5f5f5;
    }

    /* ===== Footer ===== */
    .footer-at {
      background: var(--header-gob-bg);
      padding: 18px 40px;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .footer-content {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .footer-logo {
      height: 32px;
      width: auto;
      filter: brightness(0) invert(1);
    }

    .footer-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .footer-title {
      color: #ffffff;
      font-size: 14px;
      font-family: var(--font-family-noto);
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .footer-subtitle {
      color: rgba(255,255,255,0.8);
      font-size: 11px;
      font-family: var(--font-family-noto);
      font-weight: 400;
      letter-spacing: 0.3px;
    }
  `]
})
export class AppComponent {}
