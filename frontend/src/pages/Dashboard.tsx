import { useEffect, useRef, useState, useMemo } from 'react';
import { Ticket, Clock, CheckCircle, AlertTriangle, Activity, TrendingUp, Users, ArrowUpRight, BarChart3, Award, CalendarDays, Sunrise, Sun, Moon, Boxes, ListTodo, FileText, Plus, PieChart as PieIcon, ChevronDown, ChevronUp } from 'lucide-react';
import UserAvatar from '../components/ui/UserAvatar';
import MiniCalendar from '../components/ui/MiniCalendar';
import { SkeletonStat, SkeletonList } from '../components/ui/Skeleton';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie, LineChart, Line, Legend, LabelList, ReferenceLine } from 'recharts';
import { useDashboardStore } from '../store/dashboardStore';
import { useTicketStore, type Ticket as TicketModel } from '../store/ticketStore';
import { useAuthStore } from '../store/authStore';
import { useProfileImage } from '../lib/hooks';
import NewTicketModal from '../components/tickets/NewTicketModal';
import WeatherWidget from '../components/ui/WeatherWidget';
import ChartTooltip from '../components/ui/ChartTooltip';
import { useNavigate } from 'react-router-dom';
import { CHART, CHART_SERIES, PRIORITY_CHART_COLORS } from '../lib/chartColors';

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const TECNICO_COLORS = CHART_SERIES;

const STATUS_COLORS: Record<string, string> = {
  NUEVO: CHART.blue,
  ASIGNADO: CHART.cyan,
  EN_PROCESO: CHART.amber,
  RESUELTO: CHART.emerald,
  CERRADO: '#64748b',
};

const PRIORITY_COLORS = PRIORITY_CHART_COLORS;

const PRIORITY_DOT: Record<string, string> = {
  CRITICA: 'text-rose-500',
  ALTA: 'text-orange-500',
  MEDIA: 'text-yellow-500',
  BAJA: 'text-emerald-500',
};



export default function Dashboard() {
  const { stats: dbStats, volume, technicianStats, technicianYear, fetchDashboardData, fetchTechnicianStats } = useDashboardStore();
  const { tickets, fetchTickets } = useTicketStore();
  const { user, hasPermission, isAdmin, hasRole } = useAuthStore();
  const profileImage = useProfileImage(user?.id);
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [activeStatus, setActiveStatus] = useState<number | null>(null);
  // Vista compacta por defecto; el análisis avanzado se recuerda en el navegador.
  const [showAdvanced, setShowAdvanced] = useState(() => {
    try {
      return localStorage.getItem('dashboard_advanced') === 'true';
    } catch {
      return false;
    }
  });
  const advancedRef = useRef<HTMLDivElement>(null);
  const toggleAdvanced = () => setShowAdvanced((prev) => {
    const next = !prev;
    try {
      localStorage.setItem('dashboard_advanced', String(next));
    } catch {
      // almacenamiento no disponible
    }
    if (next) {
      window.setTimeout(() => {
        advancedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
    return next;
  });
  const navigate = useNavigate();

  // Saludo dinamico segun la hora del dia + reloj en vivo
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const GreetingIcon = hour < 12 ? Sunrise : hour < 19 ? Sun : Moon;
  const heroGradient = hour < 12
    ? 'from-sky-500 via-blue-600 to-blue-800'
    : hour < 19
      ? 'from-blue-500 via-blue-700 to-blue-900'
      : 'from-slate-800 via-slate-900 to-blue-950';

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(
    () => Array.from({ length: 5 }, (_, i) => currentYear - i),
    [currentYear]
  );

  useEffect(() => {
    fetchDashboardData();
    fetchTickets();
    fetchTechnicianStats(technicianYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchDashboardData, fetchTickets]);

  // Datos del gráfico: un punto por mes con una serie apilada por técnico (top 6)
  const technicianChartData = useMemo(() => {
    const top = technicianStats.slice(0, 6);
    return MESES_CORTOS.map((mes, idx) => {
      const row: Record<string, string | number> = { mes };
      top.forEach((t) => {
        row[t.tecnicoNombre] = t.meses[idx] || 0;
      });
      return row;
    });
  }, [technicianStats]);

  const recentTickets = tickets.slice(0, 5);

  // Eventos para el calendario: cantidad de tickets creados por día
  const ticketEvents = useMemo(() => {
    const map: Record<string, number> = {};
    tickets.forEach((t) => {
      const day = t.fechaCreacion?.slice(0, 10);
      if (day) map[day] = (map[day] || 0) + 1;
    });
    return map;
  }, [tickets]);

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    tickets.forEach(t => { counts[t.estado] = (counts[t.estado] || 0) + 1; });
    return Object.entries(counts)
      .map(([name, value]) => ({ name: name.replace('_', ' '), value, color: STATUS_COLORS[name] || '#64748b' }))
      .filter(d => d.value > 0);
  }, [tickets]);

  const priorityData = useMemo(() => {
    const counts: Record<string, number> = {};
    tickets.forEach(t => { counts[t.prioridad] = (counts[t.prioridad] || 0) + 1; });
    const order = ['CRITICA', 'ALTA', 'MEDIA', 'BAJA'];
    return order
      .filter(p => counts[p])
      .map(p => ({ name: p.charAt(0) + p.slice(1).toLowerCase(), value: counts[p], color: PRIORITY_COLORS[p] }));
  }, [tickets]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    tickets.forEach(t => {
      const cat = t.subcategoriaNombre || 'Sin categoría';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name: name.length > 18 ? name.slice(0, 16) + '...' : name, fullName: name, value }));
  }, [tickets]);

  const resolutionRate = useMemo(() => {
    if (tickets.length === 0) return 0;
    const resolved = tickets.filter(t => t.estado === 'RESUELTO' || t.estado === 'CERRADO').length;
    return Math.round((resolved / tickets.length) * 100);
  }, [tickets]);

  const totalCount = dbStats?.totalTickets ?? tickets.length;
  const overdueCount = dbStats?.overdueTickets || 0;

  const stats = [
    {
      title: 'Total Tickets', value: totalCount, icon: Ticket,
      color: 'text-blue-500', bg: 'bg-blue-500/10', gradient: 'from-blue-500/20 to-blue-600/5',
      bar: 'from-blue-500 to-sky-500', pct: 100, subtitle: 'Histórico completo',
    },
    {
      title: 'En Proceso', value: dbStats?.inProgressTickets || 0, icon: Clock,
      color: 'text-amber-500', bg: 'bg-amber-500/10', gradient: 'from-amber-500/20 to-amber-600/5',
      bar: 'from-amber-400 to-orange-500',
      pct: totalCount ? Math.round(((dbStats?.inProgressTickets || 0) / totalCount) * 100) : 0,
      subtitle: 'En gestión',
    },
    {
      title: 'Resueltos', value: dbStats?.resolvedTickets || 0, icon: CheckCircle,
      color: 'text-emerald-500', bg: 'bg-emerald-500/10', gradient: 'from-emerald-500/20 to-emerald-600/5',
      bar: 'from-emerald-400 to-teal-500', pct: resolutionRate, subtitle: 'Cerrados con éxito',
    },
    {
      title: 'Vencidos', value: overdueCount, icon: AlertTriangle,
      color: 'text-rose-500', bg: 'bg-rose-500/10', gradient: 'from-rose-500/20 to-rose-600/5',
      bar: 'from-rose-500 to-red-500',
      pct: totalCount ? Math.round((overdueCount / totalCount) * 100) : 0,
      subtitle: overdueCount > 0 ? 'Requieren atención' : 'Todo al día',
      alert: overdueCount > 0,
    },
  ];

  // ==== Comparativa mensual: creados vs resueltos (últimos 6 meses) ====
  const monthlyComparison = useMemo(() => {
    const months: { key: string; label: string }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MESES_CORTOS[d.getMonth()] });
    }
    const created = new Map<string, number>();
    const resolved = new Map<string, number>();
    tickets.forEach((t) => {
      const ck = t.fechaCreacion ? t.fechaCreacion.slice(0, 7) : null;
      if (ck) created.set(ck, (created.get(ck) || 0) + 1);
      const rk = t.fechaResolucion ? t.fechaResolucion.slice(0, 7) : null;
      if (rk) resolved.set(rk, (resolved.get(rk) || 0) + 1);
    });
    return months.map((m) => ({
      name: m.label,
      Creados: created.get(m.key) || 0,
      Resueltos: resolved.get(m.key) || 0,
    }));
  }, [tickets]);

  // ==== Actividad por día de la semana (lun–dom) ====
  const weekdayData = useMemo(() => {
    const counts = Array(7).fill(0);
    tickets.forEach((t) => {
      if (!t.fechaCreacion) return;
      counts[new Date(t.fechaCreacion).getDay()]++;
    });
    const order = [1, 2, 3, 4, 5, 6, 0];
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    return order.map((dow, i) => ({
      name: labels[i],
      tickets: counts[dow],
      fill: i >= 5 ? '#94a3b8' : '#3b82f6',
    }));
  }, [tickets]);

  // ==== Top áreas / solicitantes ====
  const areaData = useMemo(() => {
    const counts: Record<string, number> = {};
    tickets.forEach((t) => {
      const area = t.entidad || t.sede || 'Sin área';
      counts[area] = (counts[area] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({
        name: name.length > 18 ? name.slice(0, 16) + '...' : name,
        fullName: name,
        value,
      }));
  }, [tickets]);

  // Resumen de actividad semanal
  const weekdayTotal = weekdayData.reduce((s, d) => s + d.tickets, 0);
  const weekdayAvg = Math.round(weekdayTotal / 7);
  const weekdayPeak = weekdayData.reduce((a, b) => (b.tickets > a.tickets ? b : a), weekdayData[0] ?? { name: '-', tickets: 0 });

  // Resumen de prioridades
  const priorityTotal = priorityData.reduce((s, d) => s + d.value, 0);

  // Resumen de volumen (últimos 7 días)
  const volumeTotal = volume.reduce((s, d) => s + d.tickets, 0);
  const volumeAvg = volume.length ? Math.round(volumeTotal / volume.length) : 0;
  const volumePeak = volume.reduce((a, b) => (b.tickets > a.tickets ? b : a), volume[0] ?? { name: '-', tickets: 0 });

  // ==== Tickets vencidos (SLA) pendientes ====
  const overdueTickets = useMemo(() => {
    return tickets
      .filter((t) => t.estado !== 'RESUELTO' && t.estado !== 'CERRADO' &&
        (t.slaEstado === 'VENCIDO' || (t.fechaVencimientoSla && new Date(t.fechaVencimientoSla).getTime() < Date.now())))
      .sort((a, b) => (a.fechaVencimientoSla || '').localeCompare(b.fechaVencimientoSla || ''))
      .slice(0, 5);
  }, [tickets]);

  const daysOverdue = (t: TicketModel) =>
    t.fechaVencimientoSla ? Math.max(0, Math.floor((Date.now() - new Date(t.fechaVencimientoSla).getTime()) / 86400000)) : 0;

  // El técnico solo atiende tickets; no se le ofrece crearlos desde el panel.
  const canCreateTicket = !hasRole('TECNICO') || isAdmin() || hasRole('SUPERVISOR');

  // ==== Atajos rápidos ====
  const quickActions = [
    { label: 'Nuevo Ticket', desc: 'Registrar incidente', icon: Plus, path: '', action: 'new' as const, gradient: 'from-sky-500 to-blue-600', shadow: 'shadow-sky-500/30', show: canCreateTicket },
    { label: 'Tickets', desc: 'Gestión de soporte', icon: Ticket, path: '/tickets', action: 'nav' as const, gradient: 'from-blue-500 to-blue-600', shadow: 'shadow-blue-500/30' },
    { label: 'Inventario', desc: 'Activos y traslados', icon: Boxes, path: '/inventario', action: 'nav' as const, gradient: 'from-cyan-500 to-teal-600', shadow: 'shadow-cyan-500/30', show: isAdmin() || hasPermission('INV_VIEW') },
    { label: 'Tareas', desc: 'Gestor de actividades', icon: ListTodo, path: '/tareas', action: 'nav' as const, gradient: 'from-teal-500 to-emerald-600', shadow: 'shadow-teal-500/30', show: hasPermission('TASK_MANAGE') },
    { label: 'Reportes', desc: 'Informes y métricas', icon: FileText, path: '/reports', action: 'nav' as const, gradient: 'from-cyan-500 to-blue-600', shadow: 'shadow-cyan-500/30', show: hasPermission('REPORT_VIEW') },
  ].filter((a) => a.show !== false);

  return (
    <div className="space-y-5">
      {/* ===== HERO: centro de operaciones ===== */}
      <div className="relative overflow-hidden rounded-hero bg-slate-950 p-px shadow-2xl shadow-blue-950/25 anim-fade-in-up">
        <div className={`relative overflow-hidden rounded-hero bg-gradient-to-br ${heroGradient} px-6 py-7 sm:px-8 sm:py-8 transition-colors duration-700`}>
          {/* Aurora + malla sutil */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(255,255,255,0.20),transparent_38%),radial-gradient(circle_at_84%_8%,rgba(34,211,238,0.30),transparent_42%),radial-gradient(circle_at_62%_108%,rgba(16,185,129,0.22),transparent_42%)]" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.10]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,.75) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.75) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              maskImage: 'radial-gradient(ellipse at 30% 20%, black, transparent 75%)',
            }}
          />
          <div className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-cyan-300/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-blue-400/25 blur-3xl" />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Foto de perfil"
                  className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl object-cover border-2 border-white/40 shadow-xl shadow-black/25"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white font-black text-xl shadow-xl shadow-black/25">
                  {user?.nombre?.charAt(0) || 'U'}{user?.apellidos?.charAt(0) || ''}
                </div>
              )}
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/15 text-[10px] font-black tracking-[0.16em] uppercase text-white/90">
                    <Activity className="w-3 h-3" />
                    Centro de operaciones
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-[10px] font-bold text-white/80">
                    <GreetingIcon className="w-3 h-3" />
                    {greeting}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight truncate">
                  {user?.nombre} {user?.apellidos}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-white/80 text-[11px] sm:text-xs font-semibold">
                  <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    <span className="capitalize">{now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                  </span>
                  <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-lg bg-emerald-400/15 px-2 py-1 text-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    Sistema en línea
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {canCreateTicket && (
                <button
                  onClick={() => setIsNewTicketModalOpen(true)}
                  className="group inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-[11px] font-black text-blue-700 shadow-lg shadow-black/15 hover:-translate-y-px hover:shadow-xl active:scale-95 transition-all"
                >
                  <span className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center group-hover:rotate-90 transition-transform">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  Nuevo ticket
                </button>
              )}
              <WeatherWidget />
            </div>
          </div>
        </div>
      </div>

      {/* Atajos rápidos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((a, i) => (
          <button
            key={a.label}
            onClick={() => (a.action === 'new' ? setIsNewTicketModalOpen(true) : navigate(a.path))}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 p-3.5 text-left shadow-sm hover:shadow-xl hover:border-blue-200 dark:hover:border-blue-500/30 hover:-translate-y-0.5 transition-all duration-300 anim-fade-in-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${a.gradient} opacity-0 group-hover:opacity-100 transition-opacity`} />
            <div className="flex items-center gap-3">
              <span className={`w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br ${a.gradient} text-white shadow-lg ${a.shadow} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                <a.icon className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black leading-tight text-slate-800 dark:text-slate-100 truncate">{a.label}</p>
                <p className="text-[10px] font-medium text-slate-400 truncate mt-0.5">{a.desc}</p>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
            </div>
          </button>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {!dbStats && tickets.length === 0
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonStat key={i} />)
          : stats.map((stat, index) => (
          <div
            key={index}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/70 p-5 shadow-sm ring-1 ring-slate-900/5 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 anim-fade-in-up"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${stat.bar}`} />
            <div className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${stat.gradient} blur-2xl opacity-80 transition-transform group-hover:scale-125`} />

            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{stat.title}</p>
                <p className="mt-2 text-4xl font-black tracking-tight text-slate-800 dark:text-white tabular-nums leading-none">{stat.value}</p>
                <span className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  stat.alert
                    ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}>
                  {stat.alert ? <AlertTriangle className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
                  {stat.subtitle}
                </span>
              </div>
              <span className={`relative w-11 h-11 shrink-0 rounded-2xl ${stat.bg} flex items-center justify-center transition-transform group-hover:scale-110 group-hover:-rotate-3 ${stat.alert ? 'animate-pulse' : ''}`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
                {stat.alert && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />}
              </span>
            </div>

            <div className="relative mt-4 flex items-center gap-2.5">
              <div className="h-1.5 flex-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${stat.bar} transition-all duration-700`} style={{ width: `${Math.min(100, stat.pct)}%` }} />
              </div>
              <span className="text-[10px] font-black tabular-nums text-slate-400">{Math.min(100, stat.pct)}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Secondary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Tasa de Resolución', value: `${resolutionRate}%`,
            caption: 'Tickets resueltos o cerrados',
            icon: TrendingUp, gradient: 'from-blue-500 to-sky-500', shadow: 'shadow-blue-500/25',
          },
          {
            label: 'Sin asignar',
            value: tickets.filter(t => !t.tecnicoId && t.estado !== 'CERRADO' && t.estado !== 'RESUELTO').length,
            caption: 'Pendientes de técnico',
            icon: AlertTriangle, gradient: 'from-amber-500 to-orange-500', shadow: 'shadow-amber-500/25',
          },
          {
            label: 'Técnicos Activos',
            value: new Set(tickets.filter(t => t.tecnicoId).map(t => t.tecnicoId)).size,
            caption: 'Con carga asignada',
            icon: Users, gradient: 'from-violet-500 to-indigo-500', shadow: 'shadow-violet-500/25',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/70 p-5 shadow-sm ring-1 ring-slate-900/5 hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <span className={`w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br ${item.gradient} text-white shadow-lg ${item.shadow} flex items-center justify-center group-hover:scale-105 transition-transform`}>
              <item.icon className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{item.label}</p>
              <p className="mt-1 text-2xl font-black tracking-tight text-slate-800 dark:text-white tabular-nums leading-none">{item.value}</p>
              <p className="mt-1 text-[10px] text-slate-400 truncate">{item.caption}</p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
          </div>
        ))}
      </div>

      {/* Barra de resumen + modo compacto */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 px-4 py-3 shadow-sm ring-1 ring-slate-900/5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-slate-800 to-slate-700 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center text-white shadow-md">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-black text-slate-800 dark:text-slate-100">Resumen operativo</p>
            <p className="text-[10px] text-slate-400">
              Vista {showAdvanced ? 'completa' : 'compacta'} · {tickets.length} tickets · actualizado en tiempo real
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleAdvanced}
          aria-expanded={showAdvanced}
          aria-controls="analisis-avanzado"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-[11px] font-black text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-500/40 hover:text-blue-600 dark:hover:text-blue-400 hover:-translate-y-px active:scale-95 transition-all self-start sm:self-auto"
        >
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {showAdvanced ? 'Ocultar análisis' : 'Ver análisis avanzado'}
        </button>
      </div>

      {/* ===== Comparativa mensual + Actividad por día de la semana ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm flex flex-col hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sky-500" />
              Creados vs Resueltos
            </h2>
            <span className="text-xs font-medium bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-slate-600 dark:text-slate-300">Últimos 6 meses</span>
          </div>
          <div className="h-[260px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCreados" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradResueltos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={8} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dx={-8} />
                <Tooltip content={<ChartTooltip formatter={(v: any, name: any) => [`${v} tickets`, name]} />} cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" />
                <Area type="monotone" dataKey="Creados" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gradCreados)" isAnimationActive animationDuration={1000} />
                <Area type="monotone" dataKey="Resueltos" stroke="#10b981" strokeWidth={2.5} fill="url(#gradResueltos)" isAnimationActive animationDuration={1000} animationBegin={200} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm flex flex-col hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-500/15 flex items-center justify-center">
                <CalendarDays className="w-[18px] h-[18px] text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Actividad por Día</h2>
                <p className="text-xs text-slate-400 font-medium">Tickets creados según el día</p>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
              Pico: {weekdayPeak.name}
            </span>
          </div>
          <div className="h-[210px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayData} margin={{ top: 14, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="weekGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60a5fa" />
                    <stop offset="100%" stopColor="#bfdbfe" />
                  </linearGradient>
                  <linearGradient id="weekGradPeak" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#60a5fa" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.12} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={8} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dx={-8} />
                <Tooltip content={<ChartTooltip formatter={(v: any) => [`${v} tickets`, 'Creados']} />} cursor={{ fill: 'rgba(100, 116, 139, 0.10)' }} />
                <Bar dataKey="tickets" radius={[8, 8, 0, 0]} maxBarSize={34} isAnimationActive animationDuration={900}>
                  {weekdayData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === weekdayPeak.name ? 'url(#weekGradPeak)' : 'url(#weekGrad)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total <b className="text-slate-800 dark:text-white tabular-nums">{weekdayTotal}</b></span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Promedio <b className="text-slate-800 dark:text-white tabular-nums">{weekdayAvg}/día</b></span>
          </div>
        </div>
      </div>

      {/* ===== Rendimiento de Técnicos: resueltos por mes con filtro por año ===== */}
      {showAdvanced && (
      <div
        id="analisis-avanzado"
        ref={advancedRef}
        className="scroll-mt-24 bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 flex items-center justify-center">
              <Award className="w-[18px] h-[18px] text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Rendimiento de Técnicos</h2>
              <p className="text-xs text-slate-400 font-medium">Tickets resueltos por cada técnico, mes a mes</p>
            </div>
          </div>
          <div className="inline-flex bg-slate-100 dark:bg-slate-800/70 rounded-xl p-1 gap-1 self-start">
            {yearOptions.map((y) => (
              <button
                key={y}
                onClick={() => fetchTechnicianStats(y)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black tabular-nums transition-all duration-300 active:scale-95 ${
                  technicianYear === y
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Gráfico apilado por mes */}
          <div className="lg:col-span-2 h-[260px] w-full">
            {technicianStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={technicianChartData} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
                  <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={8} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dx={-6} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }} />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" />
                  {technicianStats.slice(0, 6).map((t, i) => (
                    <Line
                      key={t.tecnicoId}
                      type="monotone"
                      dataKey={t.tecnicoNombre}
                      stroke={TECNICO_COLORS[i % TECNICO_COLORS.length]}
                      strokeWidth={2.5}
                      dot={{ r: 3, strokeWidth: 0, fill: TECNICO_COLORS[i % TECNICO_COLORS.length] }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                      isAnimationActive
                      animationDuration={900}
                      animationBegin={i * 120}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <Award className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-500">Sin resoluciones en {technicianYear}</p>
                <p className="text-xs text-slate-400 mt-1">Prueba con otro año usando los filtros de arriba</p>
              </div>
            )}
          </div>

          {/* Ranking de técnicos */}
          <div className="space-y-2.5 lg:max-h-[260px] lg:overflow-y-auto pr-1">
            {technicianStats.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">Aún no hay datos para este año</p>
            )}
            {technicianStats.map((t, i) => {
              const max = Math.max(...technicianStats.map((x) => x.total), 1);
              return (
                <div key={t.tecnicoId} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors">
                  <div className="relative shrink-0">
                    <UserAvatar userId={t.tecnicoId} name={t.tecnicoNombre} size={34} />
                    <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ring-2 ring-white dark:ring-slate-900 ${
                      i === 0 ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}>
                      {i + 1}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{t.tecnicoNombre}</p>
                      <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">{t.total}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-slate-200/70 dark:bg-slate-700/60 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700"
                        style={{ width: `${Math.round((t.total / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Volume Chart */}
        <div className="lg:col-span-2 bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm flex flex-col hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-500/15 flex items-center justify-center">
                <Activity className="w-[18px] h-[18px] text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Volumen de Tickets</h2>
                <p className="text-xs text-slate-400 font-medium">Tickets creados en los últimos 7 días</p>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">{volumeTotal} en 7 días</span>
          </div>
          <div className="h-[250px] w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volume} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="strokeTickets" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.12} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dx={-10} />
                <Tooltip content={<ChartTooltip formatter={(v: any) => [`${v} tickets`, 'Creados']} />} cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '5 5' }} />
                <ReferenceLine y={volumeAvg} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={1} />
                <Area
                  type="monotone"
                  dataKey="tickets"
                  stroke="url(#strokeTickets)"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorTickets)"
                  isAnimationActive
                  animationDuration={1200}
                  dot={{ r: 3, strokeWidth: 0, fill: '#2563eb' }}
                  activeDot={{ r: 7, strokeWidth: 3, stroke: '#fff', fill: '#2563eb' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">Promedio <b className="text-slate-800 dark:text-white tabular-nums">{volumeAvg}/día</b></span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Día pico <b className="text-slate-800 dark:text-white">{volumePeak.name} · {volumePeak.tickets}</b></span>
          </div>
        </div>

        {/* Status Distribution (Pie) */}
        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm flex flex-col hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 flex items-center justify-center">
              <PieIcon className="w-[18px] h-[18px] text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Distribución por Estado</h2>
              <p className="text-xs text-slate-400 font-medium">Tickets según su estado</p>
            </div>
          </div>
          <div className="relative flex items-center justify-center py-2">
            {statusData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={86}
                      paddingAngle={3}
                      cornerRadius={6}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive
                      animationDuration={900}
                      onMouseEnter={(_, index) => setActiveStatus(index)}
                      onMouseLeave={() => setActiveStatus(null)}
                    >
                      {statusData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                          opacity={activeStatus === null || activeStatus === index ? 1 : 0.45}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip hideLabel formatter={(v: any, name: any) => [`${v} tickets`, name]} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-slate-800 dark:text-white tabular-nums leading-none">
                    {activeStatus != null ? statusData[activeStatus]?.value : totalCount}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mt-1">
                    {activeStatus != null ? statusData[activeStatus]?.name : 'Total'}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-slate-400 text-sm py-10">Sin datos</p>
            )}
          </div>
          <div className="mt-3 space-y-1">
            {statusData.map((d, i) => {
              const pct = totalCount ? Math.round((d.value / totalCount) * 100) : 0;
              return (
                <button
                  key={d.name}
                  onMouseEnter={() => setActiveStatus(i)}
                  onMouseLeave={() => setActiveStatus(null)}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${activeStatus === i ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate flex-1 text-left">{d.name}</span>
                  <span className="text-xs font-black text-slate-800 dark:text-white tabular-nums">{d.value}</span>
                  <span className="text-[10px] font-bold text-slate-400 tabular-nums w-8 text-right">{pct}%</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      {showAdvanced && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Priority Bar Chart */}
        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 flex items-center justify-center">
                <AlertTriangle className="w-[18px] h-[18px] text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Tickets por Prioridad</h2>
                <p className="text-xs text-slate-400 font-medium">Distribución según urgencia</p>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{priorityTotal} total</span>
          </div>
          <div className="h-[220px] w-full">
            {priorityData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} layout="vertical" margin={{ top: 5, right: 34, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.12} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} width={72} />
                  <Tooltip content={<ChartTooltip formatter={(v: any) => [`${v} tickets (${priorityTotal ? Math.round((v / priorityTotal) * 100) : 0}%)`, 'Cantidad']} />} cursor={{ fill: 'rgba(100, 116, 139, 0.10)' }} />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={26} isAnimationActive animationDuration={900}>
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                    <LabelList dataKey="value" position="right" fill="#64748b" fontSize={11} fontWeight={700} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-sm text-center mt-10">Sin datos</p>
            )}
          </div>
        </div>

        {/* Category Bar Chart */}
        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
                <BarChart3 className="w-[18px] h-[18px] text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Top Categorías</h2>
                <p className="text-xs text-slate-400 font-medium">Subcategorías con más tickets</p>
              </div>
            </div>
            {categoryData.length > 0 && (
              <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400">
                Líder: {categoryData[0].name}
              </span>
            )}
          </div>
          <div className="h-[220px] w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 34, left: 5, bottom: 0 }}>
                  <defs>
                    <linearGradient id="catGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.12} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} width={110} />
                  <Tooltip content={<ChartTooltip formatter={(v: any, _name: any, entry: any) => [`${v} tickets`, entry.payload?.fullName]} />} cursor={{ fill: 'rgba(100, 116, 139, 0.10)' }} />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={26} fill="url(#catGrad)" isAnimationActive animationDuration={900}>
                    <LabelList dataKey="value" position="right" fill="#64748b" fontSize={11} fontWeight={700} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-sm text-center mt-10">Sin datos</p>
            )}
          </div>
        </div>
      </div>
      )}

      {/* ===== Top áreas + Tickets vencidos ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {showAdvanced && (
        <div className="bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-500/15 flex items-center justify-center">
                <Users className="w-[18px] h-[18px] text-sky-600 dark:text-sky-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Top Áreas</h2>
                <p className="text-xs text-slate-400 font-medium">Entidades con más tickets</p>
              </div>
            </div>
            {areaData.length > 0 && (
              <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400">
                Líder: {areaData[0].name}
              </span>
            )}
          </div>
          <div className="h-[220px] w-full">
            {areaData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areaData} layout="vertical" margin={{ top: 5, right: 34, left: 5, bottom: 0 }}>
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#2563eb" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.12} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} width={120} />
                  <Tooltip content={<ChartTooltip formatter={(v: any, _name: any, entry: any) => [`${v} tickets`, entry.payload?.fullName]} />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={26} fill="url(#areaGrad)" isAnimationActive animationDuration={900}>
                    <LabelList dataKey="value" position="right" fill="#64748b" fontSize={11} fontWeight={700} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-400 text-sm text-center mt-10">Sin datos</p>
            )}
          </div>
        </div>
        )}

        <div className={`bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up ${showAdvanced ? '' : 'lg:col-span-2'}`}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              Tickets Vencidos (SLA)
            </h2>
            {overdueTickets.length > 0 && (
              <button
                onClick={() => navigate('/tickets')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {overdueTickets.length === 0 ? (
            <div className="py-10 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 mb-3">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
              </div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">¡Sin tickets vencidos!</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Todos los tickets abiertos están dentro del SLA.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {overdueTickets.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => navigate(`/tickets/${t.id}`)}
                  className="group w-full text-left flex items-center gap-3 p-3 rounded-2xl border border-rose-100 dark:border-rose-500/20 bg-rose-50/40 dark:bg-rose-500/5 hover:bg-white dark:hover:bg-rose-500/10 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 anim-fade-in-up"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold shrink-0 ${PRIORITY_DOT[t.prioridad] || 'text-slate-400'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor]" />
                    {t.prioridad}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                      {t.titulo}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {t.codigo} · {t.solicitanteNombre || 'Sin solicitante'}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-black">
                    <Clock className="w-3 h-3" /> {daysOverdue(t)}d
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Tickets + Calendario */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl ring-1 ring-slate-900/5 p-6 shadow-sm hover:shadow-md transition-shadow anim-fade-in-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Ticket className="w-5 h-5 text-blue-500" />
            Tickets Recientes
          </h2>
          <button
            onClick={() => navigate('/tickets')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTickets.length === 0 ? (
          tickets.length === 0 ? (
            <SkeletonList rows={5} />
          ) : (
            <div className="py-10 text-center text-slate-500 text-sm">
              <Ticket className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              No hay tickets recientes
            </div>
          )
        ) : (
          <div className="space-y-2.5">
            {recentTickets.map((ticket, i) => (
              <button
                key={ticket.id}
                onClick={() => navigate(`/tickets/${ticket.id}`)}
                className="group w-full text-left flex items-center gap-3 sm:gap-4 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 hover:bg-white dark:hover:bg-slate-800/60 hover:border-blue-200 dark:hover:border-blue-500/30 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 anim-fade-in-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {/* Código + prioridad */}
                <div className="flex flex-col items-start gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-blue-100/60 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400">
                    {ticket.codigo}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${PRIORITY_DOT[ticket.prioridad] || 'text-slate-400'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor]" />
                    {ticket.prioridad}
                  </span>
                </div>

                {/* Asunto + meta */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {ticket.titulo}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {ticket.subcategoriaNombre || 'Sin categoría'}
                    {ticket.entidad ? ` · ${ticket.entidad}` : ''}
                    <span className="hidden sm:inline"> · {new Date(ticket.fechaCreacion).toLocaleDateString()}</span>
                  </p>
                </div>

                {/* Estado */}
                <span className={`hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase shrink-0 ${
                  ticket.estado === 'NUEVO' ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400' :
                  ticket.estado === 'EN_PROCESO' ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400' :
                  ticket.estado === 'RESUELTO' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' :
                  'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400'
                }`}>
                  {ticket.estado.replace('_', ' ')}
                </span>

                {/* Técnico asignado con avatar */}
                <div className="flex items-center gap-2.5 shrink-0 pl-2 border-l border-slate-100 dark:border-slate-800">
                  <UserAvatar userId={ticket.tecnicoId} name={ticket.tecnicoNombre} />
                  <div className="hidden sm:block min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Técnico</p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                      {ticket.tecnicoNombre || 'Sin asignar'}
                    </p>
                  </div>
                </div>

                <ArrowUpRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 shrink-0 transition-colors" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="anim-fade-in-up">
        <MiniCalendar events={ticketEvents} />
      </div>
      </div>

      {canCreateTicket && (
        <NewTicketModal 
          isOpen={isNewTicketModalOpen} 
          onClose={() => {
            setIsNewTicketModalOpen(false);
            fetchDashboardData();
          }} 
        />
      )}
    </div>
  );
}

