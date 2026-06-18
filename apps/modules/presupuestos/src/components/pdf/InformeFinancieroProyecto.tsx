// Documento PDF del informe financiero del proyecto (@react-pdf/renderer).
// Diseño sobrio y profesional (estilo informe de inversión), A4 vertical.
// Solo pinta el modelo `InformeFinanciero` (no calcula nada). Evita glifos
// Unicode que rendericen mal: estados como texto, viñetas como puntos dibujados.
import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import type { InformeFinanciero, Fila, Seccion, EscenarioCol } from '../../lib/exportProyectoFinanciero';
import { LOGO_ALSARI } from '../../lib/logoAlsari';

const C = {
  ink: '#18181b', soft: '#52525b', faint: '#a1a1aa', line: '#e4e4e7', band: '#f4f4f5',
  brand: '#27272a', accent: '#3f3f46',
  verde: '#15803d', ambar: '#b45309', rojo: '#b91c1c', azul: '#1d4ed8',
};

const s = StyleSheet.create({
  page: { paddingTop: 70, paddingBottom: 52, paddingHorizontal: 46, fontSize: 9, color: C.ink, fontFamily: 'Helvetica' },
  pageCover: { padding: 0, fontSize: 9, color: C.ink, fontFamily: 'Helvetica' },

  // Portada
  coverTop: { backgroundColor: C.brand, paddingTop: 56, paddingBottom: 40, paddingHorizontal: 46, alignItems: 'center' },
  coverLogo: { width: 130, height: 130, objectFit: 'contain', marginBottom: 14 },
  coverBrand: { color: '#fafafa', fontSize: 12, letterSpacing: 3, fontFamily: 'Helvetica-Bold' },
  coverBody: { paddingHorizontal: 46, paddingTop: 48 },
  coverKicker: { fontSize: 9, letterSpacing: 2, color: C.faint, fontFamily: 'Helvetica-Bold', marginBottom: 10 },
  coverTitle: { fontSize: 28, fontFamily: 'Helvetica-Bold', color: C.ink, marginBottom: 6, lineHeight: 1.1 },
  coverType: { fontSize: 13, color: C.azul, marginBottom: 28 },
  metaRow: { flexDirection: 'row', borderTopWidth: 0.6, borderTopColor: C.line, paddingVertical: 6 },
  metaLabel: { width: 150, color: C.faint, fontSize: 9 },
  metaValue: { flex: 1, color: C.ink, fontSize: 9, fontFamily: 'Helvetica-Bold' },
  coverNote: { marginTop: 30, fontSize: 8, color: C.faint, lineHeight: 1.4 },

  // Cabecera / pie fijos
  header: { position: 'absolute', top: 26, left: 46, right: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 0.6, borderBottomColor: C.line, paddingBottom: 8 },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerLogo: { width: 16, height: 16, objectFit: 'contain', marginRight: 6 },
  headerBrand: { fontSize: 8, letterSpacing: 1.5, color: C.soft, fontFamily: 'Helvetica-Bold' },
  headerProj: { fontSize: 8, color: C.faint },
  footer: { position: 'absolute', bottom: 24, left: 46, right: 46, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.6, borderTopColor: C.line, paddingTop: 6, fontSize: 7.5, color: C.faint },

  // Secciones
  h2: { fontSize: 12.5, fontFamily: 'Helvetica-Bold', color: C.ink, marginTop: 18, marginBottom: 7, paddingLeft: 7, borderLeftWidth: 2.5, borderLeftColor: C.accent },
  h3: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: C.soft, marginTop: 9, marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.5 },
  p: { fontSize: 9.5, color: C.ink, marginBottom: 3, lineHeight: 1.45 },

  // Tablas
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.line, paddingVertical: 3.5 },
  rowAlt: { backgroundColor: '#fafafa' },
  rowLabel: { flex: 1, color: C.soft, paddingRight: 8, paddingLeft: 3 },
  rowValue: { width: 150, textAlign: 'right', fontFamily: 'Helvetica-Bold', color: C.ink, paddingRight: 3 },

  // Escenarios
  escHead: { flexDirection: 'row', backgroundColor: C.band, paddingVertical: 4.5, paddingHorizontal: 4 },
  escRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: C.line, paddingVertical: 3.5, paddingHorizontal: 4 },
  escMetric: { flex: 1.4, color: C.soft },
  escCell: { flex: 1, textAlign: 'right' },
  escHeadCell: { flex: 1, textAlign: 'right', fontFamily: 'Helvetica-Bold', fontSize: 8.5 },

  // Cajas (veredicto / explotar-liquidar)
  box: { borderWidth: 1, borderRadius: 4, padding: 11, marginBottom: 9 },
  boxTag: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  bulletLine: { flexDirection: 'row', marginBottom: 2, alignItems: 'flex-start' },
  bulletDot: { width: 3, height: 3, borderRadius: 1.5, marginTop: 4, marginRight: 6 },

  // Calidad
  calChip: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 5 },
  calItem: { flexDirection: 'row', width: '50%', paddingVertical: 1.8, alignItems: 'center' },
  calEstado: { width: 58, fontSize: 8, fontFamily: 'Helvetica-Bold' },

  alerta: { flexDirection: 'row', marginBottom: 2.5, alignItems: 'flex-start' },
  formula: { marginBottom: 4 },
});

const verColor = (t: string) => t === 'Atractivo' ? C.verde : t === 'Defensivo' ? C.azul : t === 'Agresivo' ? C.ambar : C.rojo;
const ESTADO = {
  completo: { texto: 'Completo',  color: C.verde },
  estimado: { texto: 'Estimado',  color: C.ambar },
  faltante: { texto: 'Falta',     color: C.rojo },
} as const;
const nivelColor = (n: string) => n === 'Alta' ? C.verde : n === 'Media' ? C.ambar : C.rojo;

function Tabla({ filas }: { filas: Fila[] }) {
  return (
    <View>
      {filas.map((f, i) => (
        <View key={i} style={i % 2 === 1 ? [s.row, s.rowAlt] : s.row} wrap={false}>
          <Text style={s.rowLabel}>{f.label}</Text>
          <Text style={s.rowValue}>{f.valor}</Text>
        </View>
      ))}
    </View>
  );
}

function Bloques({ secciones }: { secciones: Seccion[] }) {
  return (
    <View>
      {secciones.map((sec, i) => (
        <View key={i} wrap={false}>
          <Text style={s.h3}>{sec.titulo}</Text>
          <Tabla filas={sec.filas} />
        </View>
      ))}
    </View>
  );
}

function Escenarios({ cols }: { cols: EscenarioCol[] }) {
  if (cols.length === 0) return null;
  return (
    <View>
      <View style={s.escHead}>
        <Text style={s.escMetric}>Métrica</Text>
        <Text style={[s.escHeadCell, { color: C.ambar }]}>Pesimista</Text>
        <Text style={s.escHeadCell}>Base</Text>
        <Text style={[s.escHeadCell, { color: C.verde }]}>Optimista</Text>
      </View>
      {cols.map((c, i) => (
        <View key={i} style={s.escRow} wrap={false}>
          <Text style={s.escMetric}>{c.metrica}</Text>
          <Text style={s.escCell}>{c.pesimista}</Text>
          <Text style={s.escCell}>{c.base}</Text>
          <Text style={s.escCell}>{c.optimista}</Text>
        </View>
      ))}
    </View>
  );
}

function Bullet({ texto, color }: { texto: string; color: string }) {
  return (
    <View style={s.bulletLine}>
      <View style={[s.bulletDot, { backgroundColor: color }]} />
      <Text style={{ flex: 1, color: C.soft }}>{texto}</Text>
    </View>
  );
}

function RunningHeader({ r }: { r: InformeFinanciero }) {
  return (
    <View style={s.header} fixed>
      <View style={s.headerLeft}>
        <Image style={s.headerLogo} src={LOGO_ALSARI} />
        <Text style={s.headerBrand}>ALSARI CAPITAL OS</Text>
      </View>
      <Text style={s.headerProj}>{r.nombreProyecto} · {r.tipoLabel}</Text>
    </View>
  );
}

function Footer({ r }: { r: InformeFinanciero }) {
  return (
    <View style={s.footer} fixed>
      <Text>Informe financiero · {r.fechaGeneracion}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

export function InformeFinancieroProyecto({ informe: r }: { informe: InformeFinanciero }) {
  const vc = verColor(r.veredictoTipo);

  return (
    <Document title={`Informe financiero — ${r.nombreProyecto}`} author="Alsari Capital OS">
      {/* Portada */}
      <Page size="A4" style={s.pageCover}>
        <View style={s.coverTop}>
          <Image style={s.coverLogo} src={LOGO_ALSARI} />
          <Text style={s.coverBrand}>ALSARI CAPITAL OS</Text>
        </View>
        <View style={s.coverBody}>
          <Text style={s.coverKicker}>INFORME FINANCIERO</Text>
          <Text style={s.coverTitle}>{r.nombreProyecto}</Text>
          <Text style={s.coverType}>{r.tipoLabel}</Text>
          {r.sociedad ? (
            <View style={s.metaRow}><Text style={s.metaLabel}>Sociedad tenedora</Text><Text style={s.metaValue}>{r.sociedad}</Text></View>
          ) : null}
          <View style={s.metaRow}><Text style={s.metaLabel}>Fecha de generación</Text><Text style={s.metaValue}>{r.fechaGeneracion}</Text></View>
          <View style={s.metaRow}><Text style={s.metaLabel}>Veredicto</Text><Text style={[s.metaValue, { color: vc }]}>{r.veredictoTipo}</Text></View>
          <Text style={s.coverNote}>
            Informe financiero estructurado. Estimaciones basadas en los datos introducidos por el usuario; no constituye asesoramiento financiero, fiscal ni legal.
          </Text>
        </View>
        <Footer r={r} />
      </Page>

      {/* Contenido */}
      <Page size="A4" style={s.page}>
        <RunningHeader r={r} />

        {/* Resumen ejecutivo */}
        <Text style={s.h2}>Resumen ejecutivo</Text>
        <View style={[s.box, { borderColor: vc }]} wrap={false}>
          <Text style={[s.boxTag, { color: vc }]}>Veredicto: {r.veredictoTipo}</Text>
          <Text style={s.p}>{r.veredictoMotivo}</Text>
          {r.veredictoBullets.map((b, i) => <Bullet key={i} texto={b} color={vc} />)}
          <Text style={{ fontSize: 7.5, color: C.faint, marginTop: 5 }}>
            Ayuda interna de análisis — no es una recomendación de inversión definitiva.
          </Text>
        </View>
        <Text style={s.h3}>Principales indicadores</Text>
        <Tabla filas={r.kpisResumen} />

        {/* Explotar vs liquidar (renta) */}
        {r.explotarLiquidar ? (
          <>
            <Text style={s.h2}>Explotar vs liquidar</Text>
            <View style={[s.box, { borderColor: C.line }]} wrap={false}>
              <Text style={[s.boxTag, { fontSize: 11, color: C.azul }]}>{r.explotarLiquidar.titulo}</Text>
              <Text style={s.p}>{r.explotarLiquidar.mensaje}</Text>
              <Text style={{ fontSize: 7.5, color: C.faint, marginTop: 4 }}>{r.explotarLiquidar.nota}</Text>
            </View>
          </>
        ) : null}

        {/* Datos introducidos */}
        <Text style={s.h2}>Datos introducidos</Text>
        <Bloques secciones={r.datosIntroducidos} />

        {/* KPIs calculados */}
        <Text style={s.h2}>KPIs calculados</Text>
        <Tabla filas={r.kpisCalculados} />

        {/* Escenarios */}
        <Text style={s.h2}>Escenarios</Text>
        <Escenarios cols={r.escenarios} />

        {/* Desglose */}
        <Text style={s.h2}>Desglose financiero</Text>
        <Bloques secciones={r.desglose} />

        {/* Supuestos */}
        <Text style={s.h2}>Supuestos</Text>
        <Tabla filas={r.supuestos} />

        {/* Calidad del dato */}
        <Text style={s.h2}>Calidad del dato</Text>
        <Text style={[s.calChip, { color: nivelColor(r.calidadNivel) }]}>{r.calidadScore}% · Calidad {r.calidadNivel}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {r.calidadCampos.map((c, i) => {
            const e = ESTADO[c.estado];
            return (
              <View key={i} style={s.calItem} wrap={false}>
                <Text style={[s.calEstado, { color: e.color }]}>{e.texto}</Text>
                <Text style={{ flex: 1, color: c.estado === 'faltante' ? C.faint : C.soft }}>
                  {c.label}{c.critico && c.estado === 'faltante' ? ' (clave)' : ''}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Alertas */}
        <Text style={s.h2}>Alertas y limitaciones</Text>
        {r.alertas.map((al, i) => <Bullet key={i} texto={al} color={C.faint} />)}

        {/* Anexo */}
        <Text style={s.h2}>Anexo de cálculo</Text>
        {r.formulas.map((fm, i) => (
          <View key={i} style={s.formula} wrap={false}>
            <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 9 }}>{fm.nombre}</Text>
            <Text style={{ color: C.soft, fontSize: 8.5 }}>{fm.formula}</Text>
          </View>
        ))}

        <Footer r={r} />
      </Page>
    </Document>
  );
}
