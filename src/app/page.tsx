"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UsersThree as Users, CalendarDots as Calendar, CheckCircle as CheckCircle2, Pulse as Activity } from "@phosphor-icons/react";
import { ArrowRight } from "lucide-react";
import { CSIEvent, Member } from "@/lib/types";
import { getStoredEvents, getStoredMembers } from "@/lib/eventsStorage";
import styles from "./overview.module.css";

export default function Home() {
  const [events, setEvents] = useState<CSIEvent[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    setEvents(getStoredEvents());
    setMembers(getStoredMembers());

    const handleEvents = (e: any) => {
      if (e.detail) setEvents(e.detail);
      else setEvents(getStoredEvents());
    };
    const handleMembers = (e: any) => {
      if (e.detail) setMembers(e.detail);
      else setMembers(getStoredMembers());
    };

    window.addEventListener("csi_events_updated", handleEvents);
    window.addEventListener("csi_members_updated", handleMembers);

    return () => {
      window.removeEventListener("csi_events_updated", handleEvents);
      window.removeEventListener("csi_members_updated", handleMembers);
    };
  }, []);

  const totalMembers = members.length;
  const activeEvents = events.filter((e) => e.status !== "completed").length;
  const completedEvents = events.filter((e) => e.status === "completed").length;
  const totalEvents = events.length;

  const newCoords = members.filter((m) => m.member_type === "new_coordinator").length;
  const oldCoords = members.filter((m) => m.member_type === "old_coordinator").length;

  const statCards = [
    {
      label: "ACTIVE COORDINATORS",
      value: totalMembers,
      sub: `${newCoords} New • ${oldCoords} Senior/Old`,
      material: styles.blue,
      icon: Users,
    },
    {
      label: "TOTAL EVENTS",
      value: totalEvents,
      sub: "Active term calendar",
      material: styles.royal,
      icon: Calendar,
    },
    {
      label: "COMPLETED EVENTS",
      value: completedEvents,
      sub: `${activeEvents} upcoming / active`,
      material: styles.lime,
      icon: CheckCircle2,
    },
    {
      label: "PLATFORM STATUS",
      value: "Online",
      sub: "CSI Chapter Active",
      material: styles.online,
      icon: Activity,
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-csi-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-csi-ink tracking-tight">Overview Dashboard</h1>
          <p className="text-csi-muted text-lg mt-1">Overview of CSI chapter operations.</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`csi-panel ${styles.widget} ${card.material} p-5 lg:p-3 xl:p-5`}
            >
              <div className="flex items-center justify-between gap-1 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider">
                  {card.label}
                </span>
                <Icon weight="duotone" size={28} className="csi-icon shrink-0" aria-hidden="true" />
              </div>
              <p className={`csi-stat ${styles.value} mb-1.5`}>{card.value}</p>
              <p className="text-sm font-medium">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Table */}
      <div className={`csi-night csi-panel text-csi-ink ${styles.activity} overflow-hidden`}>
        <div className={`${styles.tableHeader} px-4 sm:px-7 py-5 border-b flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className={styles.heading}>Recent Events Activity</h2>
            <p className="text-sm text-csi-muted">Latest CSI events and their coordinators</p>
          </div>
          <Link
            href="/events"
            className="text-base text-csi-accent hover:underline underline-offset-4 font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Go to Events Manager</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-csi-field border-b border-csi-border font-bold">
                <th className="py-4 px-6">EVENT NAME</th>
                <th className="py-4 px-6">DATE</th>
                <th className="py-4 px-6">STATUS</th>
                <th className="py-4 px-6">ASSIGNED COORDINATORS</th>
                <th className="py-4 px-6 text-right">VIEW</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-csi-border">
              {events.slice(0, 6).map((event) => {
                const statusMap: Record<string, { text: string; cls: string }> = {
                  planned: { text: "Planned", cls: "border state-pending" },
                  confirmed: { text: "Confirmed", cls: "border state-confirmed" },
                  completed: { text: "Completed", cls: "border state-completed" },
                };
                const statusInfo = statusMap[event.status] || { text: event.status, cls: "state-closed" };

                return (
                  <tr key={event.id} className="transition-colors">
                    <td className={`${styles.eventName} py-4 px-6`}>
                      {event.event_name}
                    </td>
                    <td className="py-4 px-6 text-csi-muted font-mono whitespace-nowrap">
                      {event.event_date}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`${styles.badge} inline-block px-3.5 py-1 font-bold ${statusInfo.cls}`}>
                        {statusInfo.text}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-csi-ink">
                      {event.assigned_coordinators.length > 0 ? (
                        event.assigned_coordinators.join(", ")
                      ) : (
                        <span className="text-csi-muted italic">None Assigned</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        href={`/events/${event.id}`}
                        className={`csi-control ${styles.action} inline-block whitespace-nowrap px-3 py-1.5`}
                      >
                        Container →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Navigation Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          href="/events"
          className="group p-7 csi-panel bg-csi-surface rounded-2xl border-2 border-csi-border hover:border-csi-shine hover:shadow-xl transition"
        >
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-csi-glass text-csi-link flex items-center justify-center mb-4">
              <Calendar className="w-7 h-7" />
            </div>
            <ArrowRight className="w-6 h-6 text-csi-muted group-hover:text-csi-link group-hover:translate-x-1 transition" />
          </div>
          <h2 className="text-2xl font-extrabold text-csi-ink group-hover:text-csi-link transition">
            Events Hub &amp; Creation
          </h2>
          <p className="text-[19px] text-csi-muted mt-1.5 leading-relaxed">
            Create events, assign coordinators, and use the 4-in-1 event container to generate documents and forms.
          </p>
        </Link>

        <Link
          href="/members"
          className="group p-7 csi-panel bg-csi-surface rounded-2xl border-2 border-csi-border hover:border-csi-shine hover:shadow-xl transition"
        >
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-csi-glass text-csi-link flex items-center justify-center mb-4">
              <Users className="w-7 h-7" />
            </div>
            <ArrowRight className="w-6 h-6 text-csi-muted group-hover:text-csi-link group-hover:translate-x-1 transition" />
          </div>
          <h2 className="text-2xl font-extrabold text-csi-ink group-hover:text-csi-link transition">
            Members Database &amp; Workload
          </h2>
          <p className="text-[19px] text-csi-muted mt-1.5 leading-relaxed">
            Manage {totalMembers} members, check availability, and see how many events each has coordinated.
          </p>
        </Link>
      </div>
    </div>
  );
}
