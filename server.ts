import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import axios from "axios";
import cors from "cors";
import { chromium } from "playwright";
import nodemailer from "nodemailer";

const app = express();
const PORT = 3000;

// Rama Judicial API Base URL
const RAMA_API_URL = "https://consultaprocesos.ramajudicial.gov.co/api/v1";

const commonHeaders = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "es-CO,es;q=0.9,en-US;q=0.8,en;q=0.7",
  "Origin": "https://consultaprocesos.ramajudicial.gov.co"
};

async function startServer() {
  app.use(cors());
  app.use(express.json());

  const RAMA_FRONTEND_URL = "https://consultaprocesos.ramajudicial.gov.co/Procesos/NumeroRadicacion";

  // Selectores de la Rama Judicial centralizados
  const SELECTORS = {
    INPUT_RADICACION: 'input[placeholder*="Radicación"]',
    RADIO_TODOS: 'input[type="radio"][value="false"]',
    LABEL_TODOS: 'label:has-text("Todos"), label:has-text("Todos los procesos")',
    BTN_CONSULTAR: 'button:has-text("Consultar"), button:has-text("CONSULTAR"), .btn-primary',
    LINK_RESULTADO: 'button.v-btn, a, span, td', // Priorizando botones Vuetify
    DETALLE_ACTUACIONES: '.table-actuaciones, #tablaActuaciones, .actuaciones'
  };

  // Lock simple para evitar ejecuciones simultáneas de Playwright
  let isBrowserBusy = false;

  // API Routes
  app.get("/api/search", async (req, res) => {
    const { radicacion } = req.query;
    if (typeof radicacion !== "string") return res.status(400).json({ error: "Radicación inválida" });
    
    const cleanRadicacion = radicacion.trim().replace(/\D/g, "");
    const executionId = Math.random().toString(36).substring(7).toUpperCase();

    // Control de concurrencia
    if (isBrowserBusy) {
      console.warn(`[${executionId}] Búsqueda rechazada: El servidor está ocupado. Target: ${cleanRadicacion}`);
      return res.status(429).json({ error: "El servidor judicial está ocupado procesando otra consulta. Intente en unos segundos." });
    }

    isBrowserBusy = true;
    console.log(`[${executionId}] === SEARCH START === Target: ${cleanRadicacion}`);

    let browser;
    try {
      console.log(`[${executionId}] 1. Launching browser...`);
      browser = await chromium.launch({ 
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const context = await browser.newContext({
        userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        viewport: { width: 1280, height: 720 }
      });
      
      const page = await context.newPage();

      // Interceptores para capturar datos de la lista y del detalle
      let capturedList: any = null;
      let capturedDetail: any = null;
      let capturedActuaciones: any[] = [];
      let capturedSujetos: any = null;

      page.on('response', async (response) => {
        const url = response.url();
        const status = response.status();
        const timestamp = new Date().toISOString();
        
        if (url.includes('/api/')) {
          console.log(`[${executionId}] [${timestamp}] API Detectada: ${url} [Status: ${status}]`);
        }

        if (status === 200) {
          try {
            if (url.toLowerCase().includes('numeroradicacion')) {
              capturedList = await response.json();
              console.log(`[${executionId}] [${timestamp}] API LISTA: ¡DATOS CAPTURADOS!`);
            } else if (url.toLowerCase().includes('detalle') || url.includes('/Detalle')) {
              capturedDetail = await response.json();
              console.log(`[${executionId}] [${timestamp}] API DETALLE: ¡DATOS CAPTURADOS!`);
            } else if (url.toLowerCase().includes('actuaciones')) {
              const data = await response.json();
              capturedActuaciones.push(data);
              console.log(`[${executionId}] [${timestamp}] API ACTUACIONES: ¡DATOS CAPTURADOS! (${capturedActuaciones.length})`);
            } else if (url.toLowerCase().includes('sujetos')) {
              capturedSujetos = await response.json();
              console.log(`[${executionId}] [${timestamp}] API SUJETOS: ¡DATOS CAPTURADOS!`);
            }
          } catch (e) {
            // No es JSON o error al parsear
          }
        }
      });

      console.log(`[${executionId}] 2. Navegando a la Rama Judicial...`);
      await page.goto(RAMA_FRONTEND_URL, { 
        waitUntil: 'networkidle',
        timeout: 60000 
      });

      console.log(`[${executionId}] 3. Llenando formulario...`);
      
      await page.waitForSelector(SELECTORS.INPUT_RADICACION, { timeout: 20000 });
      await page.click(SELECTORS.INPUT_RADICACION);
      await page.fill(SELECTORS.INPUT_RADICACION, "");
      await page.locator(SELECTORS.INPUT_RADICACION).pressSequentially(cleanRadicacion, { delay: 50 });
      
      await page.evaluate(`(sel) => {
        const el = document.querySelector(sel);
        if (el) {
          ['input', 'change', 'blur'].forEach(ev => el.dispatchEvent(new Event(ev, { bubbles: true })));
        }
      }`, SELECTORS.INPUT_RADICACION);

      // Seleccionar filtro "Todos"
      try {
        const todosLabel = await page.$(SELECTORS.LABEL_TODOS);
        if (todosLabel) {
          await todosLabel.click();
        } else {
          await page.check(SELECTORS.RADIO_TODOS, { force: true }).catch(() => {});
        }
      } catch (e) {
        console.warn(`[${executionId}] - No se pudo asegurar el filtro 'Todos'`);
      }

      await page.click('body', { position: { x: 0, y: 0 } });

      console.log(`[${executionId}] 4. Ejecutando Búsqueda...`);
      
      const btn = await page.waitForSelector(SELECTORS.BTN_CONSULTAR, { timeout: 10000 });
      if (btn) {
        await btn.evaluate(`el => el.disabled = false`);
        await btn.click({ delay: 100 });
        await page.keyboard.press('Enter');
      }

      // Esperar lista de resultados
      console.log(`[${executionId}] 5. Esperando resultados...`);
      let listRetries = 0;
      let foundVisually = false;
      
      while (listRetries < 25) {
        if (capturedList && capturedList.procesos?.length > 0) {
          await new Promise(r => setTimeout(r, 3000)); // Espera renderizado
          break;
        }
        
        // Verificación visual de botones de radicado
        const count = await page.locator('button.v-btn').filter({ hasText: cleanRadicacion }).count();
        if (count > 0) {
          console.log(`[${executionId}] - Resultados detectados visualmente.`);
          foundVisually = true;
          break;
        }

        const bodyContent = await page.innerText('body');
        if (bodyContent.includes("No se encontraron procesos") || bodyContent.includes("0 procesos encontrados")) {
          console.log(`[${executionId}] - No se encontraron resultados.`);
          break;
        }

        await new Promise(r => setTimeout(r, 1000));
        listRetries++;
      }

      if (!capturedList && foundVisually) {
        capturedList = { procesos: [{ idProceso: "0", numeroRadicacion: cleanRadicacion }], cantidad: 1 };
      }

      if (!capturedList || !capturedList.procesos?.length) {
        return res.json({ procesos: [], cantidad: 0, message: "No se encontraron procesos." });
      }

      console.log(`[${executionId}] 6. Accediendo al detalle...`);
      
      let scrapeData: any = null;
      try {
        // Intentamos localizar el botón del radicado usando el texto limpio
        const radicadoBtn = page.locator('button.v-btn, a').filter({ hasText: cleanRadicacion }).first();
        
        const isVisible = await radicadoBtn.isVisible({ timeout: 10000 }).catch(() => false);
        
        if (isVisible) {
          console.log(`[${executionId}] - Botón radicado visible. Iniciando secuencia de click...`);
          await radicadoBtn.scrollIntoViewIfNeeded();
          await page.waitForTimeout(500);
          await radicadoBtn.click({ delay: 100 });
          console.log(`[${executionId}] - Click exitoso. Esperando detalle...`);
        } else {
          // Fallback final a búsqueda por DOM manual si el locator falla
          console.log(`[${executionId}] - Locator no visualiza el botón. Usando fallback manual...`);
          const found = await page.evaluate(`(rad) => {
            const el = Array.from(document.querySelectorAll('button.v-btn, td, span, a'))
              .find(e => e.innerText.replace(/\\D/g, "").includes(rad));
            if (el) {
              el.scrollIntoView();
              el.click();
              return true;
            }
            return false;
          }`, cleanRadicacion);
          console.log(`[${executionId}] - Fallback manual exitoso: ${found}`);
        }
        
        // Esperar elementos clave del detalle para confirmar renderizado SPA
        console.log(`[${executionId}] - Esperando renderizado de secciones del detalle...`);
        await page.waitForSelector(':text("DATOS DEL PROCESO"), :text("SUJETOS PROCESALES"), :text("INFORMACIÓN DEL PROCESO"), .table-actuaciones', { 
          timeout: 25000 
        }).catch(() => {
          console.warn(`[${executionId}] - Timeout esperando visual del detalle.`);
        });

        // Espera de gracia para que se disparen las APIs automáticas y el DOM se estabilice
        await page.waitForTimeout(5000);

        // Diagnóstico inicial del DOM
        const domStats = await page.evaluate(() => {
          return {
            tables: document.querySelectorAll('table').length,
            rows: document.querySelectorAll('tr').length,
            visibleTabs: Array.from(document.querySelectorAll('.v-tab, [role="tab"]')).map(t => (t as any).innerText.trim())
          };
        });
        console.log(`[${executionId}] - Estado inicial detalle: ${domStats.tables} tablas, ${domStats.rows} filas. Tabs: ${domStats.visibleTabs.join(', ')}`);

        // 5.5 Diagnóstico dirigido a "DATOS DEL PROCESO"
        console.log(`[${executionId}] - Buscando contenedor de DATOS DEL PROCESO...`);
        const sectionInfo = await page.evaluate(() => {
          const headers = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, .v-toolbar__title, .v-card-title, .v-subheader, .title'));
          const target = headers.find(h => (h as any).innerText?.toUpperCase().includes('DATOS DEL PROCESO'));
          
          const container = target?.closest('.v-card') || target?.closest('.v-window-item') || target?.parentElement || document.body;
          
          return {
            hasHeader: !!target,
            visible: (container as any).offsetParent !== null,
            text: (container as any).innerText.substring(0, 500),
            tables: container.querySelectorAll('table').length
          };
        });
        console.log(`[${executionId}] - Diagnóstico Detalle:`, JSON.stringify(sectionInfo));

        // Estrategia de Extracción Pasiva: Intentar capturar lo que ya esté renderizado
        const extractDOM = async () => {
          const bodyText = await page.locator('body').innerText().catch(() => "");
          
          const extractValue = (label: string) => {
            const regex = new RegExp(`${label}:?\\s*(.+)`, 'i');
            const match = bodyText.match(regex);
            return match?.[1]?.trim() ?? null;
          };

          const datosBasicos = {
            'Fecha de Radicación': extractValue('Fecha de Radicación'),
            'Despacho': extractValue('Despacho'),
            'Ponente': extractValue('Ponente'),
            'Tipo de Proceso': extractValue('Tipo de Proceso'),
            'Clase de Proceso': extractValue('Clase de Proceso'),
            'Subclase de Proceso': extractValue('Subclase de Proceso'),
            'Recurso': extractValue('Recurso'),
            'Ubicación del Expediente': extractValue('Ubicación del Expediente'),
            'Contenido de Radicación': extractValue('Contenido de Radicación')
          };

          const tablesData = await page.evaluate(`(() => {
            function matrixToObjects(matrix) {
              if (!matrix || !Array.isArray(matrix) || matrix.length === 0) return null;
              
              // Filtrar posibles nulidades dentro de la matriz
              const cleanMatrix = matrix.filter(r => Array.isArray(r) && r.length > 0);
              if (cleanMatrix.length === 0) return null;
              
              // Detectar si es una tabla de metadatos (ej: Solo 2 filas donde una es "Fecha de consulta")
              const tableText = cleanMatrix.map(r => r.join(' ')).join(' ').toUpperCase();
              if (tableText.includes('FECHA DE CONSULTA') || tableText.includes('FECHA DE REPLICACIÓN')) {
                console.log("Ignorando tabla de metadatos judicial");
                return null;
              }

              const headers = cleanMatrix[0].map((h, i) => {
                const cleanHeader = (h || "").toString().trim().toLowerCase()
                  .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Quitar tildes
                
                if (cleanHeader.includes("consecutivo")) return "consecutivo";
                if (cleanHeader === "fecha" || cleanHeader.includes("fecha actuacion") || cleanHeader.includes("fecha de actuacion")) return "fechaActuacion";
                if (cleanHeader === "actuacion") return "actuacion";
                if (cleanHeader === "anotacion") return "anotacion";
                if (cleanHeader.includes("fecha registro") || cleanHeader.includes("fecha de registro")) return "fechaRegistro";
                if (cleanHeader.includes("fecha inicial") || cleanHeader.includes("fecha de inicio")) return "fechaInicial";
                if (cleanHeader.includes("fecha final") || cleanHeader.includes("fecha de fin")) return "fechaFinal";
                return cleanHeader;
              });
              const rows = cleanMatrix.slice(1);
              
              return rows.map(row => {
                const obj = {};
                headers.forEach((h, i) => {
                  obj[h] = row[i] || "";
                });
                return obj;
              });
            }

            function getTableByKeywords(keywords) {
              const tables = Array.from(document.querySelectorAll('table'));
              for (const table of tables) {
                const headText = (table.innerText || "").toUpperCase();
                if (keywords.every(k => headText.includes(k.toUpperCase()))) {
                  const matrix = Array.from(table.rows).map(r => Array.from(r.cells).map(c => (c.innerText || "").trim()));
                  return matrixToObjects(matrix);
                }
              }
              return null;
            }

            function getTableDataByHeader(headerText) {
              const normalized = headerText.toUpperCase().trim();
              const targets = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, .v-toolbar__title, .v-card-title, span, strong, b, .title'));
              const target = targets.find(el => {
                const txt = (el.innerText || "").toUpperCase().trim();
                return txt.includes(normalized) && txt.length < 80;
              });

              let table = null;
              if (target) {
                let container = target.closest('.v-card') || target.closest('.v-window-item') || target.closest('.v-tabs-items') || target.parentElement;
                table = container?.querySelector('table');
                if (!table) {
                  let next = target.nextElementSibling;
                  while (next && !table) {
                    table = (next.tagName === 'TABLE') ? next : next.querySelector('table');
                    next = next.nextElementSibling;
                  }
                }
              }

              if (!table) {
                // Fallback: Cualquier tabla que parezca de datos
                const tables = Array.from(document.querySelectorAll('table'));
                table = tables.find(t => (t.innerText || "").includes(":") || t.rows.length > 5);
              }

              if (table) {
                const matrix = Array.from(table.rows).map(r => Array.from(r.cells).map(c => (c.innerText || "").trim()));
                return matrixToObjects(matrix);
              }
              return null;
            }

            return {
              sujetosProcesales: getTableByKeywords(['Sujeto', 'Tipo']) || getTableByKeywords(['A. Activa', 'A. Pasiva']) || getTableDataByHeader('SUJETOS PROCESALES') || getTableDataByHeader('SUJETOS'),
              actuaciones: getTableByKeywords(['Fecha', 'Actuación', 'Anotación']) || getTableByKeywords(['Fecha', 'Anotación']) || getTableDataByHeader('ACTUACIONES'),
              documentos: getTableByKeywords(['Documento', 'Fecha']) || getTableDataByHeader('DOCUMENTOS'),
              fullText: document.body.innerText.substring(0, 10000)
            };
          })()`) as any;

          return {
            datosBasicos,
            sujetosProcesales: tablesData?.sujetosProcesales || null,
            actuaciones: tablesData?.actuaciones || null,
            documentos: tablesData?.documentos || null,
            fullText: tablesData?.fullText || bodyText.substring(0, 10000)
          };
        };

        scrapeData = await extractDOM();
        console.log(`[${executionId}] - Captura DOM inicial: Actuaciones=${scrapeData?.actuaciones?.length || 0}, Sujetos=${scrapeData?.sujetosProcesales ? (Array.isArray(scrapeData.sujetosProcesales) ? scrapeData.sujetosProcesales.length : Object.keys(scrapeData.sujetosProcesales).length) : 0}, Datos=${scrapeData?.datosBasicos ? Object.keys(scrapeData.datosBasicos).length : 0}`);

        // 1. Activar exclusivamente la pestaña ACTUACIONES.
        console.log(`[${executionId}] [NUEVA ESTRATEGIA] Actuaciones - Inicio`);
        const tabClicked = await page.evaluate(() => {
          const tabs = Array.from(document.querySelectorAll('.v-tab, button, [role="tab"], .v-btn'));
          const target = tabs.find(t => {
            const txt = (t as any).innerText?.toUpperCase() || "";
            return txt.includes('ACTUACIO') || txt.includes('HISTORIAL');
          });
          if (target) {
            (target as any).click();
            return true;
          }
          return false;
        });
        console.log(`[${executionId}] [NUEVA ESTRATEGIA] Click en pestaña Actuaciones: ${tabClicked}`);

        // 1. Después del click: esperar desaparición del texto "Cargando... Por favor espere" y filas reales
        try {
          await page.waitForFunction(() => {
            const rows = document.querySelectorAll('tbody tr');
            return rows.length > 1 &&
              !document.body.innerText.includes('Cargando... Por favor espere');
          }, { timeout: 15000 });
        } catch (waitErr: any) {
          console.log(`[${executionId}] [NUEVA ESTRATEGIA] page.waitForFunction wait completed/timeout: ${waitErr.message}`);
        }

        // 2 & 5. Evaluar la presencia y número de filas de tbody (reales del body)
        const stats = await page.evaluate(() => {
          const tbodyRows = Array.from(document.querySelectorAll('tbody tr')) as any[];
          const bodyRows = tbodyRows.filter(tr => {
            const cells = Array.from(tr.querySelectorAll('td')) as any[];
            const hasHeaders = tr.querySelectorAll('th').length > 0;
            return cells.length > 0 && !hasHeaders;
          });
          return {
            found: bodyRows.length > 0,
            rowCount: bodyRows.length
          };
        });

        const tableAppears = stats.found;
        const rowCount = stats.rowCount;

        // 6 & 7. Logs dedicados
        console.log(`[${executionId}] [NUEVA ESTRATEGIA] === LOGS DE CAPTURA ===`);
        console.log(`[${executionId}] - ¿La tabla aparece?: ${tableAppears ? 'SÍ' : 'NO'}`);
        console.log(`[${executionId}] - Cantidad de filas: ${rowCount}`);
        if (tableAppears) {
          const rowArrays = await page.evaluate(() => {
            const tbodyRows = Array.from(document.querySelectorAll('tbody tr')) as any[];
            
            // Ignorar headers th completamente. Una fila real del body no tiene th, tiene td.
            const bodyRows = tbodyRows.filter((tr: any) => {
              const cells = Array.from(tr.querySelectorAll('td')) as any[];
              const hasHeaders = tr.querySelectorAll('th').length > 0;
              return cells.length > 0 && !hasHeaders;
            });

            return bodyRows.map((tr: any) => {
              return (Array.from(tr.querySelectorAll('td')) as any[]).map((td: any) => (td.innerText || "").trim());
            });
          });

          // Mostrar logs formateados según especificación
          rowArrays.forEach((row, idx) => {
            console.log(`Fila ${idx + 1}:`);
            console.log(JSON.stringify(row, null, 2));
          });
        } else {
          console.log(`[${executionId}] - No se detectó ninguna tabla o fila de actuaciones.`);
        }
        console.log(`[${executionId}] [NUEVA ESTRATEGIA] === FIN LOGS DE CAPTURA ===`);
        
        if (tableAppears) {
          console.log(`[${executionId}] [NUEVA ESTRATEGIA] Re-extrayendo DOM con actuaciones visibles sin persistir en Firebase para esta fase...`);
          const freshScrapData = await extractDOM();
          // NO estructurar todavía actuaciones en Firebase ni guardarlas en base de datos como indica la directriz.
          if (freshScrapData?.documentos && freshScrapData.documentos.length > 0) {
            scrapeData.documentos = freshScrapData.documentos;
          }
          if (freshScrapData?.sujetosProcesales && freshScrapData.sujetosProcesales.length > 0) {
            scrapeData.sujetosProcesales = freshScrapData.sujetosProcesales;
          }
        }
        
        console.log(`[${executionId}] - Scraping DOM completado: ${scrapeData?.actuaciones?.length || 0} actuaciones detectadas.`);
      } catch (e: any) {
        console.error(`[${executionId}] - Error en flujo de detalle: ${e.message}`);
      }

      // Consolidar toda la información (API + DOM)
      const finalScrapeData = scrapeData || {};
      const baseDetail = capturedDetail || {};
      const baseline = (capturedList?.procesos?.length > 0) ? capturedList.procesos[0] : {};
      
      // Mapeo de campos de API a nombres amigables para el frontend si el scraping falló
      const apiAsDatosBasicos: any = {};
      if (Object.keys(baseDetail).length > 0) {
        if (baseDetail.despacho) apiAsDatosBasicos['Despacho'] = baseDetail.despacho;
        if (baseDetail.ponente) apiAsDatosBasicos['Ponente'] = baseDetail.ponente;
        if (baseDetail.tipoProceso) apiAsDatosBasicos['Tipo de Proceso'] = baseDetail.tipoProceso;
        if (baseDetail.claseProceso) apiAsDatosBasicos['Clase de Proceso'] = baseDetail.claseProceso;
        if (baseDetail.fechaRadicacion) apiAsDatosBasicos['Fecha de Radicación'] = baseDetail.fechaRadicacion;
      }

      // Priorizar datos de la API inicial para campos clave
      const mergedDetail = {
        ...baseDetail,
        // Datos básicos: Mezclar prioritariamente los de la API inicial (baseline)
        baselineInfo: {
          idProceso: baseline.idProceso,
          numeroRadicacion: baseline.numeroRadicacion,
          despacho: baseline.despacho,
          departamento: baseline.departamento,
          fechaUltimaActuacion: baseline.fechaUltimaActuacion,
          sujetosProcesalesBase: baseline.sujetosProcesales
        },
        datosBasicos: (() => {
          const merged: any = { ...apiAsDatosBasicos };
          const scraped = finalScrapeData.datosBasicos || {};
          for (const [key, val] of Object.entries(scraped)) {
            if (val !== null && val !== undefined && String(val).trim() !== "") {
              merged[key] = val;
            }
          }
          return merged;
        })(),
        // Sujetos: Preferir la tabla detallada del scraper si existe, si no el string de la API
        sujetosProcesales: (finalScrapeData.sujetosProcesales && finalScrapeData.sujetosProcesales.length > 0)
          ? finalScrapeData.sujetosProcesales
          : (capturedSujetos || baseline.sujetosProcesales || null),
        
        actuaciones: (finalScrapeData.actuaciones && finalScrapeData.actuaciones.length > 0) 
          ? finalScrapeData.actuaciones 
          : (capturedActuaciones.length > 0 ? (capturedActuaciones[0]?.actuaciones || capturedActuaciones[0]) : null),
          
        documentos: finalScrapeData.documentos || null,
        source: capturedDetail ? 'api_intercept' : 'dom_hybrid',
        scrapedAt: new Date().toISOString()
      };

      // Si no capturamos capturedList pero tenemos datosBasicos, podemos fabricar un baseline de procesos para que el frontend y el guardado de Firebase no fallen
      let responseList = capturedList;
      if (!responseList || !responseList.procesos || responseList.procesos.length === 0) {
        responseList = {
          procesos: [{
            idProceso: baseline.idProceso || "0",
            numeroRadicacion: cleanRadicacion,
            fechaUltimaActuacion: baseline.fechaUltimaActuacion || mergedDetail.scrapedAt,
            despacho: mergedDetail.datosBasicos?.Despacho,
            departamento: mergedDetail.datosBasicos?.Departamento || baseline.departamento,
          }],
          cantidad: 1
        };
      }

      const finalResponse = {
        ...responseList,
        detalleExpediente: mergedDetail,
        executionId: executionId,
        timestampFinished: new Date().toISOString()
      };

      console.log(`[${executionId}] - ESTRUCTURA FINAL PARA FIREBASE (VISTA PREVIA):`);
      // Loggear una versión simplificada de actuaciones para no saturar logs pero ver la estructura
      if (finalResponse.detalleExpediente && finalResponse.detalleExpediente.actuaciones) {
        const sample = Array.isArray(finalResponse.detalleExpediente.actuaciones) ? finalResponse.detalleExpediente.actuaciones.slice(0, 1) : 'No es array';
        console.log(`[${executionId}] - Muestra de Actuaciones:`, JSON.stringify(sample));
      }

      console.log(`[${executionId}] [${new Date().toISOString()}] 7. Finalizado. Detalle: ${finalResponse.detalleExpediente ? 'CON DATOS' : 'VACÍO'}`);
      return res.json(finalResponse);

    } catch (error: any) {
      console.error(`[${executionId}] ERROR:`, error.message);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error en la automatización", detail: error.message });
      }
    } finally {
      isBrowserBusy = false;
      if (browser) {
        await browser.close().catch(() => {});
        console.log(`[${executionId}] [${new Date().toISOString()}] 8. Navegador cerrado.`);
      }
    }
  });


  app.get("/api/details/:id", async (req, res) => {
    const { id } = req.params;
    console.log(`[BACKEND] API Actuaciones for ID: ${id}`);
    
    try {
      // Direct API call for Actuaciones
      const response = await axios.get(`${RAMA_API_URL}/Procesos/Actuaciones/${id}`, {
        params: {
          pagina: 1
        },
        headers: {
          ...commonHeaders,
          "Referer": `https://consultaprocesos.ramajudicial.gov.co/Procesos/Detalle/${id}`
        },
        timeout: 15000
      });

      if (response.data) {
        res.json(response.data);
      } else {
        res.status(404).json({ error: "No se encontraron actuaciones para este proceso" });
      }
    } catch (error: any) {
      console.error(`[BACKEND] Details API Error:`, error.message);
      res.status(500).json({ error: "Error al cargar las actuaciones desde la Rama Judicial" });
    }
  });

  // Proxy route for summarize (keeping current working logic)
  app.post("/api/summarize", async (req, res) => {
    const { text } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Gemini API key not configured" });
    }
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      
      const prompt = `Analiza esta actuación judicial y explícala en términos sencillos para alguien que no es abogado. Indica si requiere alguna acción urgente del usuario (Responde en español):\n\n${text}`;
      
      const result = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: prompt
      });
      
      res.json({ summary: result.text });
    } catch (error: any) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Error con la IA", details: error.message });
    }
  });

  // API Route to send emails with real SMTP or Simulation Mode fallback
  app.post("/api/send-email", async (req, res) => {
    const { to, subject, htmlText, plainText } = req.body;
    if (!to) {
      return res.status(400).json({ error: "El campo 'to' es obligatorio" });
    }

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: SMTP_HOST,
          port: parseInt(SMTP_PORT || "587"),
          secure: SMTP_PORT === "465",
          auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
          },
        });

        const info = await transporter.sendMail({
          from: SMTP_FROM || SMTP_USER,
          to,
          subject,
          text: plainText || htmlText,
          html: htmlText,
        });

        console.log(`[EMAIL] Correo real enviado exitosamente a ${to}: MessageId: ${info.messageId}`);
        return res.json({ success: true, message: `Correo real enviado exitosamente a ${to}`, messageId: info.messageId });
      } catch (err: any) {
        console.error("[EMAIL] Error en envío de correo SMTP:", err);
        return res.status(500).json({ error: "Error de servidor al enviar el correo vía SMTP", details: err.message });
      }
    } else {
      console.log(`[EMAIL-SIMULATION] Destinatario: ${to}\nAsunto: ${subject}\nContenido:\n${plainText || htmlText}`);
      return res.json({ 
        success: true, 
        simulated: true, 
        message: `[Simulación] Correo registrado en servidor para ${to}. Configure las credenciales SMTP en los Ajustes para enviar correos reales.` 
      });
    }
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[MajoJustiAlert] API-First Server initialized at port ${PORT}`);
  });
}

startServer();
