// Documento PDF del informe financiero del proyecto (@react-pdf/renderer).
// Render declarativo, A4 vertical, sobrio y profesional. Solo pinta el modelo
// `InformeFinanciero` que construye exportProyectoFinanciero.ts (no calcula nada).
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import type { InformeFinanciero, Fila, Seccion, EscenarioCol } from '../../lib/exportProyectoFinanciero';

const COLORS = {
  ink: '#1a1a1a', soft: '#555', faint: '#888', line: '#dddddd', band: '#f4f4f5',
  brand: '#27272a', accentBg: '#f0f0f1',
  verde: '#15803d', ambar: '#b45309', rojo: '#b91c1c', azul: '#1d4ed8',
};

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 44, fontSize: 9, color: COLORS.ink, fontFamily: 'Helvetica' },
  // Portada
  coverWrap: { flexGrow: 1, justifyContent: 'center' },
  brand: { fontSize: 11, letterSpacing: 2, color: COLORS.faint, fontFamily: 'Helvetica-Bold', marginBottom: 24 },
  coverTitle: { fontSize: 26, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  coverType: { fontSize: 13, color: COLORS.azul, marginBottom: 24 },
  coverMeta: { fontSize: 10, color: COLORS.soft, marginBottom: 3 },
  // Secciones
  h2: { fontSize: 13, fontFamily: 'Helvetica-Bold', marginTop: 16, marginBottom: 6, paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  h3: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: COLORS.soft, marginTop: 8, marginBottom: 3 },
  p: { fontSize: 9.5, color: COLORS.ink, marginBottom: 3, lineHeight: 1.4 },
  // Tablas
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: COLORS.line, paddingVertical: 3 },
  rowLabel: { flex: 1, color: COLORS.soft, paddingRight: 8 },
  rowValue: { width: 130, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  // Escenarios
  escHead: { flexDirection: 'row', backgroundColor: COLORS.band, paddingVertical: 4, paddingHorizontal: 4 },
  escRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: COLORS.line, paddingVertical: 3, paddingHorizontal: 4 },
  escMetric: { flex: 1.4, color: COLORS.soft },
  escCell: { flex: 1, textAlign: 'right' },
  escHeadCell: { flex: 1, textAlign: 'right', fontFamily: 'Helvetica-Bold', fontSize: 8.5 },
  // Veredicto
  veredictoBox: { borderWidth: 1, borderRadius: 4, padding: 10, marginBottom: 8 },
  veredictoTag: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 3 },
  bullet: { flexDirection: 'row', marginBottom: 1.5 },
  bulletDot: { width: 8 },
  // Calidad
  calChip: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  calItem: { flexDirection: 'row', width: '50%', paddingVertical: 1.5 },
  calIcon: { width: 12, fontFamily: 'Helvetica-Bold' },
  // Alertas
  alerta: { flexDirection: 'row', marginBottom: 2 },
  // Pie
  footer: { position: 'absolute', bottom: 24, left: 44, right: 44, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.5, borderTopColor: COLORS.line, paddingTop: 6, fontSize: 7.5, color: COLORS.faint },
});

const veredictoColor = (t: string) =>
  t === 'Atractivo' ? COLORS.verde : t === 'Defensivo' ? COLORS.azul : t === 'Agresivo' ? COLORS.ambar : COLORS.rojo;
const estadoIcon = (e: string) => e === 'completo' ? '●' : e === 'estimado' ? '◐' : '○';
const estadoColor = (e: string) => e === 'completo' ? COLORS.verde : e === 'estimado' ? COLORS.ambar : COLORS.rojo;

function FilasTabla({ filas }: { filas: Fila[] }) {
  return (
    <View>
      {filas.map((f, i) => (
        <View key={i} style={s.row} wrap={false}>
          <Text style={s.rowLabel}>{f.label}</Text>
          <Text style={s.rowValue}>{f.valor}</Text>
        </View>
      ))}
    </View>
  );
}

function SeccionBloques({ secciones }: { secciones: Seccion[] }) {
  return (
    <View>
      {secciones.map((sec, i) => (
        <View key={i} wrap={false}>
          <Text style={s.h3}>{sec.titulo}</Text>
          <FilasTabla filas={sec.filas} />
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
        <Text style={[s.escHeadCell, { color: COLORS.ambar }]}>Pesimista</Text>
        <Text style={s.escHeadCell}>Base</Text>
        <Text style={[s.escHeadCell, { color: COLORS.verde }]}>Optimista</Text>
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

function Footer({ nombre }: { nombre: string }) {
  return (
    <View style={s.footer} fixed>
      <Text>Alsari Capital OS · Informe financiero · {nombre}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

export function InformeFinancieroProyecto({ informe: r }: { informe: InformeFinanciero }) {
  const vColor = veredictoColor(r.veredictoTipo);
  return (
    <Document title={`Informe financiero — ${r.nombreProyecto}`} author="Alsari Capital OS">
      {/* Página 1: portada + resumen ejecutivo */}
      <Page size="A4" style={s.page}>
        <View style={s.coverWrap}>
          <Text style={s.brand}>ALSARI CAPITAL OS</Text>
          <Text style={s.coverTitle}>{r.nombreProyecto}</Text>
          <Text style={s.coverType}>{r.tipoLabel}</Text>
          {r.sociedad ? <Text style={s.coverMeta}>Sociedad tenedora: {r.sociedad}</Text> : null}
          <Text style={s.coverMeta}>Fecha de generación: {r.fechaGeneracion}</Text>
          <Text style={[s.coverMeta, { marginTop: 18, fontSize: 8.5, color: COLORS.faint }]}>
            Informe financiero estructurado. Estimaciones basadas en los datos introducidos por el usuario.
          </Text>
        </View>
        <Footer nombre={r.nombreProyecto} />
      </Page>

      {/* Página 2+: contenido */}
      <Page size="A4" style={s.page}>
        {/* Resumen ejecutivo */}
        <Text style={s.h2}>Resumen ejecutivo</Text>
        <View style={[s.veredictoBox, { borderColor: vColor }]} wrap={false}>
          <Text style={[s.veredictoTag, { color: vColor }]}>Veredicto: {r.veredictoTipo}</Text>
          <Text style={s.p}>{r.veredictoMotivo}</Text>
          {r.veredictoBullets.map((b, i) => (
            <View key={i} style={s.bullet}>
              <Text style={[s.bulletDot, { color: vColor }]}>•</Text>
              <Text style={{ flex: 1, color: COLORS.soft }}>{b}</Text>
            </View>
          ))}
          <Text style={{ fontSize: 7.5, color: COLORS.faint, marginTop: 5 }}>
            Ayuda interna de análisis — no es una recomendación de inversión definitiva.
          </Text>
        </View>
        <Text style={s.h3}>Principales indicadores</Text>
        <FilasTabla filas={r.kpisResumen} />

        {/* Datos introducidos */}
        <Text style={s.h2}>Datos introducidos</Text>
        <SeccionBloques secciones={r.datosIntroducidos} />

        {/* KPIs calculados */}
        <Text style={s.h2}>KPIs calculados</Text>
        <FilasTabla filas={r.kpisCalculados} />

        {/* Escenarios */}
        <Text style={s.h2}>Escenarios</Text>
        <Escenarios cols={r.escenarios} />

        {/* Desglose financiero */}
        <Text style={s.h2}>Desglose financiero</Text>
        <SeccionBloques secciones={r.desglose} />

        {/* Supuestos */}
        <Text style={s.h2}>Supuestos</Text>
        <FilasTabla filas={r.supuestos} />

        {/* Calidad del dato */}
        <Text style={s.h2}>Calidad del dato</Text>
        <Text style={[s.calChip, { color: estadoColor(r.calidadNivel === 'Alta' ? 'completo' : r.calidadNivel === 'Media' ? 'estimado' : 'faltante') }]}>
          {r.calidadScore}% · {r.calidadNivel}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {r.calidadCampos.map((c, i) => (
            <View key={i} style={s.calItem} wrap={false}>
              <Text style={[s.calIcon, { color: estadoColor(c.estado) }]}>{estadoIcon(c.estado)}</Text>
              <Text style={{ flex: 1, color: c.estado === 'faltante' ? COLORS.faint : COLORS.soft }}>
                {c.label}{c.critico && c.estado === 'faltante' ? ' (clave)' : ''}
              </Text>
            </View>
          ))}
        </View>

        {/* Alertas / limitaciones */}
        <Text style={s.h2}>Alertas y limitaciones</Text>
        {r.alertas.map((al, i) => (
          <View key={i} style={s.alerta}>
            <Text style={s.bulletDot}>–</Text>
            <Text style={{ flex: 1, color: COLORS.soft }}>{al}</Text>
          </View>
        ))}

        {/* Anexo de cálculo */}
        <Text style={s.h2}>Anexo de cálculo</Text>
        {r.formulas.map((fm, i) => (
          <View key={i} style={{ marginBottom: 3 }} wrap={false}>
            <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 9 }}>{fm.nombre}</Text>
            <Text style={{ color: COLORS.soft, fontSize: 8.5 }}>{fm.formula}</Text>
          </View>
        ))}

        <Footer nombre={r.nombreProyecto} />
      </Page>
    </Document>
  );
}
