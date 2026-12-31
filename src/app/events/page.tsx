"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Users,
  LayoutGrid,
  List,
} from "lucide-react";
import { CalendarDotsIcon as Calendar, MapPinIcon as MapPin, TrophyIcon as Trophy, ClockIcon as Clock, CheckCircleIcon as CheckCircle2, MedalIcon as Award, TrashIcon as Trash2, ArrowRightIcon as ArrowRight } from "@phosphor-icons/react";
import styles from "./events-manager.module.css";
import { CSIEvent, BRANCHES } from "@/lib/types";
import { getStoredEvents, deleteEvent } from "@/lib/eventsStorage";
import { formatOrdinalDate } from "@/lib/certificateExport";
import CreateEventModal from "@/components/CreateEventModal";

const statusStyles: Record<string, { text: string; class: string; icon: any }> = {
  planned: {
    text: "Planned",
    class: "border state-pending",
    icon: Clock,
  },
  confirmed: {
    text: "Confirmed",
    class: "border state-confirmed",
    icon: CheckCircle2,
  },
  completed: {
    text: "Completed",
    class: "border state-completed",
    icon: Trophy,
  },
};

export default function EventsArchivePage() {
  const [events, setEvents] = useState<CSIEvent[]>([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "active" | "completed">("all");
  const [filterMode, setFilterMode] = useState<string>("all");
  const [filterBranch, setFilterBranch] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const reloadEvents = () => {
    setEvents(getStoredEvents());
  };

  useEffect(() => {
    reloadEvents();

    const handleEvents = (e: any) => {
      if (e.detail) setEvents(e.detail);
      else reloadEvents();
    };

    window.addEventListener("csi_events_updated", handleEvents);
    return () => {
      window.removeEventListener("csi_events_updated", handleEvents);
    };
  }, []);

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete the event "${name}"?`)) {
      deleteEvent(id);
      reloadEvents();
    }
  };

  // KPI Metrics Calculation
  const metrics = useMemo(() => {
    const totalEvents = events.length;
    const completedEvents = events.filter((e) => e.status === "completed").length;
    const activeEvents = events.filter((e) => e.status !== "completed").length;

    const uniqueCoordinators = new Set<string>();
    let totalVerifiedAttendees = 0;

    events.forEach((e) => {
      e.assigned_coordinators?.forEach((c) => uniqueCoordinators.add(c));
      totalVerifiedAttendees += e.feedback_attendees?.length || e.registered_attendees?.length || 0;
    });

    return {
      totalEvents,
      completedEvents,
      activeEvents,
      coordinatorsMobilized: uniqueCoordinators.size,
      totalVerifiedAttendees,
    };
  }, [events]);

  // Multi-criteria Filtering
  const filtered = useMemo(() => {
    return events.filter((e) => {
      // Tab Status Filter
      if (activeTab === "active" && e.status === "completed") return false;
      if (activeTab === "completed" && e.status !== "completed") return false;

      // Mode Filter
      if (filterMode !== "all" && e.mode !== filterMode) return false;

      // Target Branch Filter
      if (filterBranch !== "all" && !e.target_branches?.includes(filterBranch)) return false;

      // Search (Matches title, venue, coordinator name, or description)
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchTitle = e.event_name.toLowerCase().includes(query);
        const matchVenue = e.venue?.toLowerCase().includes(query);
        const matchDesc = e.brief_description?.toLowerCase().includes(query);
        const matchCoord = e.assigned_coordinators?.some((c) => c.toLowerCase().includes(query));
        if (!matchTitle && !matchVenue && !matchDesc && !matchCoord) return false;
      }

      return true;
    });
  }, [events, activeTab, filterMode, filterBranch, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort(
      (a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime()
    );
  }, [filtered]);

  // Featured Highlight Event: prioritizes active/upcoming event, or most recent completed
  const activeOrUpcomingEvent = useMemo(() => {
    const activeList = events.filter((e) => e.status !== "completed");
    if (activeList.length > 0) {
      return [...activeList].sort(
        (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
      )[0];
    }
    return events[0] || null;
  }, [events]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Header with Title and Create Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-csi-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-csi-ink tracking-tight">
            Events Manager
          </h1>
          <p className="text-csi-muted text-[16px] mt-1.5 max-w-3xl">
            Manage upcoming events and browse past competitions, workshops, and flagship events hosted by CSI SB RSET.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="csi-control csi-control--lime font-extrabold px-5 py-3 rounded-xl text-[16px] transition shadow-lg flex items-center gap-2 self-start md:self-auto shrink-0 border border-csi-shine"
        >
          <Plus className="w-5 h-5" />
          <span>Create New Event</span>
        </button>
      </div>

      {/* KPI Summary Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`csi-panel ${styles.metric} bg-csi-surface border border-csi-border p-5 flex items-center gap-4`}>
          <div className="w-12 h-12 rounded-xl bg-csi-glass border border-csi-border flex items-center justify-center text-csi-link shrink-0">
            <Trophy weight="duotone" className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-csi-muted uppercase tracking-wider block">
              Total Events Hosted
            </span>
            <span className="csi-stat text-2xl font-black text-csi-ink font-mono">{metrics.totalEvents}</span>
          </div>
        </div>

        <div className={`csi-panel ${styles.metric} bg-csi-surface border border-csi-border p-5 flex items-center gap-4`}>
          <div className="w-12 h-12 rounded-xl bg-csi-glass border border-csi-border flex items-center justify-center text-csi-link shrink-0">
            <Clock weight="duotone" className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-csi-muted uppercase tracking-wider block">
              Active / Upcoming
            </span>
            <span className="csi-stat text-2xl font-black text-csi-link font-mono">{metrics.activeEvents}</span>
          </div>
        </div>

        <div className={`csi-panel ${styles.metric} bg-csi-surface border border-csi-border p-5 flex items-center gap-4`}>
          <div className="w-12 h-12 rounded-xl bg-csi-field border border-csi-border flex items-center justify-center text-csi-positive shrink-0">
            <CheckCircle2 weight="duotone" className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-csi-muted uppercase tracking-wider block">
              Completed Events
            </span>
            <span className="csi-stat text-2xl font-black text-csi-positive font-mono">{metrics.completedEvents}</span>
          </div>
        </div>
      </div>

      {/* FEATURED ACTIVE OR LATEST EVENT HIGHLIGHT CONTAINER */}
      {activeOrUpcomingEvent && (
        <div className={`csi-panel ${styles.spotlight} border p-6 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-csi-border pb-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`${styles.dot} w-2.5 h-2.5 shrink-0 rounded-full ${
                  activeOrUpcomingEvent.status !== "completed"
                    ? "bg-csi-lime"
                    : "bg-csi-mint"
                }`}
              ></span>
              <span data-active={activeOrUpcomingEvent.status !== "completed"} className={`${styles.label} text-xs uppercase tracking-widest px-3 py-1`}>
                {activeOrUpcomingEvent.status !== "completed"
                  ? "Current Spotlight • Active Event Container"
                  : "Latest Event Container"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/events/${activeOrUpcomingEvent.id}`}
                className="text-sm font-extrabold flex items-center gap-1.5 transition underline"
              >
                <span>Open Full Workspace</span>
                <ArrowRight weight="bold" className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className={`csi-title ${styles.title}`}>{activeOrUpcomingEvent.event_name}</h2>
                <span data-mode={activeOrUpcomingEvent.mode} className={`${styles.tag} text-xs px-2.5 py-0.5 font-bold`}>
                  {activeOrUpcomingEvent.mode}
                </span>
                <span data-status={activeOrUpcomingEvent.status}
                  className={`${styles.tag} text-xs px-2.5 py-0.5 font-bold uppercase`}>
                  {activeOrUpcomingEvent.status}
                </span>
              </div>

              <div className="flex items-center gap-5 text-sm flex-wrap font-medium">
                <span className="flex items-center gap-1.5 font-mono">
                  <Calendar weight="duotone" className="w-4 h-4 text-csi-link" />
                  {formatOrdinalDate(activeOrUpcomingEvent.event_date)}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin weight="duotone" className="w-4 h-4 text-csi-link" />
                  {activeOrUpcomingEvent.venue}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-csi-positive" />
                  {activeOrUpcomingEvent.assigned_coordinators.length} Coordinators Assigned
                </span>
              </div>

              {activeOrUpcomingEvent.brief_description && (
                <p className="text-sm line-clamp-2">
                  {activeOrUpcomingEvent.brief_description}
                </p>
              )}
            </div>

            <div className={`csi-inset ${styles.coordinators} p-4 space-y-3 flex flex-col justify-between`}>
              <div>
                <span className={`${styles.caption} text-xs uppercase tracking-wider block mb-2`}>
                  Assigned Coordinators
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {activeOrUpcomingEvent.assigned_coordinators.length > 0 ? (
                    activeOrUpcomingEvent.assigned_coordinators.map((name) => (
                      <span
                        key={name}
                        className={`${styles.name} px-2.5 py-1 text-xs font-medium`}
                      >
                        {name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs italic">None Assigned</span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <Link
                  href={`/events/${activeOrUpcomingEvent.id}`}
                  className="csi-control csi-control--lime flex-1 py-2 px-2 text-center"
                >
                  Manage Container
                </Link>
                <Link
                  href={`/events/${activeOrUpcomingEvent.id}/certificates`}
                  className={`csi-control ${styles.certificates} py-2 px-3 flex items-center gap-1`}
                  title="Certificate Studio"
                >
                  <Award weight="duotone" className="w-3.5 h-3.5" />
                  <span>Certificates</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Control Bar: Status Tabs, Search, Filters, View Toggle */}
      <div className="space-y-4">
        {/* Archive Status Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-csi-border pb-3">
          <div className={`${styles.segments} flex flex-wrap items-center gap-2 p-1.5`}>
            <button
              aria-pressed={activeTab === "all"}
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "all"
                  ? "bg-csi-brand shadow-md"
                  : "text-csi-muted hover:text-csi-ink"
              }`}
            >
              <span>All Events</span>
              <span className="px-1.5 py-0.5 rounded-full bg-csi-glass text-[10px]">
                {events.length}
              </span>
            </button>

            <button
              aria-pressed={activeTab === "active"}
              onClick={() => setActiveTab("active")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "active"
                  ? "bg-csi-brand shadow-md"
                  : "text-csi-muted hover:text-csi-ink"
              }`}
            >
              <span>Active &amp; Planned</span>
              <span className="px-1.5 py-0.5 rounded-full bg-csi-glass text-[10px]">
                {metrics.activeEvents}
              </span>
            </button>

            <button
              aria-pressed={activeTab === "completed"}
              onClick={() => setActiveTab("completed")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                activeTab === "completed"
                  ? "bg-csi-brand shadow-md"
                  : "text-csi-muted hover:text-csi-ink"
              }`}
            >
              <span>Completed Archive</span>
              <span className="px-1.5 py-0.5 rounded-full bg-csi-glass text-[10px]">
                {metrics.completedEvents}
              </span>
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className={`${styles.segments} flex items-center gap-2 p-1 self-end sm:self-auto`}>
            <button
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg text-xs font-bold transition ${
                viewMode === "grid"
                  ? "bg-csi-brand"
                  : "text-csi-muted hover:text-csi-ink"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`p-2 rounded-lg text-xs font-bold transition ${
                viewMode === "table"
                  ? "bg-csi-brand"
                  : "text-csi-muted hover:text-csi-ink"
              }`}
              title="Table Directory View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-csi-muted" />
            <input
              type="text"
              placeholder="Search archive by title, venue, coordinator name, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus placeholder:text-csi-muted font-medium"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-csi-field border border-csi-border text-xs text-csi-ink focus:outline-none focus:border-csi-focus font-semibold"
            >
              <option value="all">All Modes</option>
              <option value="Offline">Offline</option>
              <option value="Online">Online</option>
            </select>

            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-csi-field border border-csi-border text-xs text-csi-ink focus:outline-none focus:border-csi-focus font-semibold"
            >
              <option value="all">All Target Branches</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  Dept: {b}
                </option>
              ))}
            </select>

            <span className="text-xs text-csi-muted font-mono font-semibold px-2 py-1 rounded bg-csi-field border border-csi-border">
              {sorted.length} events listed
            </span>
          </div>
        </div>
      </div>

      {/* ARCHIVE CONTENT: GRID OR TABLE */}
      {sorted.length === 0 ? (
        <div className="csi-panel bg-csi-surface rounded-2xl border border-csi-border p-12 text-center space-y-4 shadow-xl">
          <Trophy weight="duotone" className="w-12 h-12 text-csi-link mx-auto" />
          <h3 className="text-lg font-bold text-csi-ink">No Archive Events Match Your Filters</h3>
          <p className="text-sm text-csi-muted max-w-md mx-auto">
            Try adjusting your search query, status tab, or branch filter to browse other hosted events.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setActiveTab("all");
              setFilterMode("all");
              setFilterBranch("all");
            }}
            className="px-4 py-2 bg-csi-brand hover:bg-csi-raised text-csi-link hover:text-csi-ink rounded-lg text-xs font-bold transition border border-csi-border"
          >
            Clear All Filters
          </button>
        </div>
      ) : viewMode === "grid" ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sorted.map((event) => {
            const statusInfo = statusStyles[event.status] || {
              text: event.status,
              class: "state-closed",
              icon: Clock,
            };
            const StatusIcon = statusInfo.icon;
            const verifiedCount =
              event.feedback_attendees?.length || event.registered_attendees?.length || 0;

            return (
              <div
                key={event.id}
                className={`csi-panel ${styles.tile} border p-5 flex flex-col justify-between space-y-4 group`}
              >
                {/* Top Status & Mode Bar */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`${styles.status} text-xs px-2.5 py-1 font-bold flex items-center gap-1.5 ${statusInfo.class}`}
                    >
                      <StatusIcon weight="duotone" className="w-3.5 h-3.5" />
                      <span>{statusInfo.text}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span data-mode={event.mode} className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-csi-glass border border-csi-border text-csi-muted">
                        {event.mode}
                      </span>
                      <button
                        onClick={() => handleDelete(event.id, event.event_name)}
                        className="p-1 rounded text-csi-muted hover:text-csi-danger hover:bg-csi-raised transition"
                        title="Delete Event"
                      >
                        <Trash2 weight="bold" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Date */}
                  <div>
                    <Link
                      href={`/events/${event.id}`}
                      className={`${styles.tileTitle} transition line-clamp-2`}
                    >
                      {event.event_name}
                    </Link>
                    <div className="flex items-center gap-2 text-xs text-csi-muted font-mono mt-1">
                      <Calendar weight="duotone" className="w-3.5 h-3.5 text-csi-link" />
                      <span>{formatOrdinalDate(event.event_date)}</span>
                    </div>
                  </div>

                  {/* Venue & Target Branches */}
                  <div className="space-y-1.5 text-xs text-csi-muted">
                    <div className="flex items-center gap-1.5 text-csi-muted truncate">
                      <MapPin weight="duotone" className="w-3.5 h-3.5 text-csi-link shrink-0" />
                      <span className="truncate">{event.venue}</span>
                    </div>

                    {event.target_branches && event.target_branches.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {event.target_branches.slice(0, 5).map((b) => (
                          <span
                            key={b}
                            className="px-1.5 py-0.5 rounded bg-csi-field border border-csi-border text-[10px] text-csi-muted"
                          >
                            {b}
                          </span>
                        ))}
                        {event.target_branches.length > 5 && (
                          <span className="px-1.5 py-0.5 rounded bg-csi-field text-[10px] text-csi-muted">
                            +{event.target_branches.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Coordinators Chips */}
                  <div className="pt-2 border-t border-csi-border">
                    <span className="text-[11px] font-bold text-csi-link uppercase tracking-wider block mb-1">
                      Coordinators ({event.assigned_coordinators?.length || 0}):
                    </span>
                    <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                      {event.assigned_coordinators && event.assigned_coordinators.length > 0 ? (
                        event.assigned_coordinators.map((name) => (
                          <span
                            key={name}
                            className="px-2 py-0.5 rounded bg-csi-field border border-csi-border text-[11px] text-csi-link font-medium"
                          >
                            {name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-csi-muted italic">None assigned</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="pt-3 border-t border-csi-border flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono text-csi-muted">
                    <span className="text-csi-positive font-bold">{verifiedCount}</span> participants
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/events/${event.id}/certificates`}
                      className="px-2.5 py-1.5 rounded-lg bg-csi-glass hover:bg-csi-raised text-csi-accent border border-csi-border text-xs font-bold transition flex items-center gap-1"
                      title="Certificate Studio"
                    >
                      <Award weight="duotone" className="w-3.5 h-3.5" />
                      <span>Studio</span>
                    </Link>

                    <Link
                      href={`/events/${event.id}`}
                      className="px-3 py-1.5 rounded-lg bg-csi-brand hover:bg-csi-raised text-xs font-bold transition flex items-center gap-1"
                    >
                      <span>Open</span>
                      <ArrowRight weight="bold" className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE DIRECTORY VIEW */
        <div className="csi-panel bg-csi-surface rounded-2xl border border-csi-border shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-csi-border flex items-center justify-between bg-csi-heading">
            <h2 className="text-base font-bold text-csi-ink">Event Archive Directory</h2>
            <span className="text-xs text-csi-muted">
              Showing {sorted.length} events in archive
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-csi-border text-csi-muted bg-csi-heading text-xs font-bold">
                  <th className="py-3 px-5 text-csi-ink">EVENT NAME</th>
                  <th className="py-3 px-5 text-csi-ink">DATE &amp; VENUE</th>
                  <th className="py-3 px-5 text-csi-ink">STATUS</th>
                  <th className="py-3 px-5 text-csi-ink">COORDINATORS</th>
                  <th className="py-3 px-5 text-csi-ink text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-csi-border text-sm">
                {sorted.map((event) => {
                  const statusInfo = statusStyles[event.status] || {
                    text: event.status,
                    class: "state-closed",
                    icon: Clock,
                  };

                  return (
                    <tr key={event.id} className="hover:bg-csi-raised transition">
                      <td className="py-3.5 px-5 font-bold text-csi-ink">
                        <Link href={`/events/${event.id}`} className="hover:text-csi-link">
                          {event.event_name}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-csi-muted pt-0.5">
                          <span data-mode={event.mode} className="px-1.5 py-0.5 rounded bg-csi-glass text-[10px]">
                            {event.mode}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-csi-muted font-mono text-xs">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <Calendar weight="duotone" className="w-3.5 h-3.5 text-csi-link" />
                            <span>{formatOrdinalDate(event.event_date)}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-csi-muted">
                            <MapPin weight="duotone" className="w-3.5 h-3.5 text-csi-link" />
                            <span>{event.venue}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${statusInfo.class}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        {event.assigned_coordinators && event.assigned_coordinators.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {event.assigned_coordinators.map((name) => (
                              <span
                                key={name}
                                className="px-2 py-0.5 rounded bg-csi-field border border-csi-border text-xs text-csi-link font-medium"
                              >
                                {name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-csi-muted italic text-xs">None Assigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/events/${event.id}/certificates`}
                            className="p-1.5 rounded-lg bg-csi-glass hover:bg-csi-raised text-csi-accent border border-csi-border transition"
                            title="Certificate Studio"
                          >
                            <Award weight="duotone" className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/events/${event.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-csi-brand hover:bg-csi-raised text-csi-link hover:text-csi-ink border border-csi-border text-xs font-bold transition shadow-sm"
                          >
                            <span>Open</span>
                            <ArrowRight weight="bold" className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => handleDelete(event.id, event.event_name)}
                            className="p-1.5 rounded-lg text-csi-muted hover:text-csi-danger hover:bg-csi-raised transition"
                            title="Delete Event"
                          >
                            <Trash2 weight="bold" className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      <CreateEventModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          reloadEvents();
        }}
        onEventCreated={() => {
          reloadEvents();
        }}
      />
    </div>
  );
}
