"use client";

import { useEffect, useState, FormEvent } from "react";
import { MagnifyingGlassIcon as Search, PlusIcon as Plus, PencilSimpleIcon as Pencil, TrashIcon as Trash2, XIcon as X } from "@phosphor-icons/react";
import { Member } from "@/lib/types";
import {
  getStoredMembers,
  syncMembersWithSupabase,
  addMember,
  updateMember,
  deleteMember,
} from "@/lib/eventsStorage";

const DOMAIN_OPTIONS = [
  "Executive",
  "Operations",
  "Creative",
  "Documentation",
  "Marketing",
  "Technical",
];

const domainColors: Record<string, string> = {
  Executive: "text-csi-link",
  Operations: "text-csi-ink",
  Creative: "text-csi-accent",
  Documentation: "text-csi-muted",
  Marketing: "text-csi-positive",
  Technical: "text-csi-link",
};

const memberTypeLabel: Record<string, { text: string; class: string }> = {
  old_coordinator: {
    text: "Old Coordinator",
    class: "bg-csi-field text-csi-link border border-csi-border",
  },
  new_coordinator: {
    text: "New Coordinator",
    class: "bg-csi-field text-csi-positive border border-csi-border",
  },
};

const EMPTY_FORM = {
  name: "",
  role: "",
  domain: "Operations",
  class_batch: "",
  member_type: "new_coordinator" as "old_coordinator" | "new_coordinator",
  is_active: true,
  events_coordinated_count: 0,
};

export default function MembersPage() {
  const [membersList, setMembersList] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [filterDomain, setFilterDomain] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formState, setFormState] = useState(EMPTY_FORM);

  useEffect(() => {
    setMembersList(getStoredMembers());
    syncMembersWithSupabase().then((fresh) => {
      if (fresh && fresh.length > 0) setMembersList(fresh);
    });

    const handleUpdated = (e: Event) => {
      const detail = (e as CustomEvent<Member[]>).detail;
      setMembersList(Array.isArray(detail) ? detail : getStoredMembers());
    };
    window.addEventListener("csi_members_updated", handleUpdated);
    return () => window.removeEventListener("csi_members_updated", handleUpdated);
  }, []);

  const domains = Array.from(new Set(membersList.map((m) => m.domain)));

  const filtered = membersList.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.role.toLowerCase().includes(search.toLowerCase()) ||
      m.class_batch.toLowerCase().includes(search.toLowerCase());
    const matchDomain = filterDomain === "all" || m.domain === filterDomain;
    return matchSearch && matchDomain;
  });

  const openAddModal = () => {
    setEditingMember(null);
    setFormState(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setFormState({
      name: member.name,
      role: member.role,
      domain: member.domain,
      class_batch: member.class_batch,
      member_type: member.member_type,
      is_active: member.is_active,
      events_coordinated_count: member.events_coordinated_count,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.role.trim() || !formState.class_batch.trim()) {
      return;
    }

    if (editingMember) {
      updateMember({
        ...editingMember,
        name: formState.name.trim(),
        role: formState.role.trim(),
        domain: formState.domain,
        class_batch: formState.class_batch.trim(),
        member_type: formState.member_type,
        is_active: formState.is_active,
        events_coordinated_count: Number(formState.events_coordinated_count) || 0,
      });
    } else {
      addMember({
        name: formState.name.trim(),
        role: formState.role.trim(),
        domain: formState.domain,
        class_batch: formState.class_batch.trim(),
        member_type: formState.member_type,
        is_active: formState.is_active,
        events_coordinated_count: Number(formState.events_coordinated_count) || 0,
      });
    }

    setMembersList(getStoredMembers());
    setIsModalOpen(false);
  };

  const handleDelete = (member: Member) => {
    if (!window.confirm(`Remove ${member.name} from the member roster?`)) return;
    deleteMember(member.id);
    setMembersList(getStoredMembers());
  };

  return (
    <div className="member-directory space-y-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="border-b border-csi-border pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-csi-ink tracking-tight">
            Members Database
          </h1>
          <p className="text-csi-muted text-[15px] mt-1">
            Manage active members, coordinator categories, semester batches, and completed event counts.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-csi-brand font-bold text-sm flex items-center gap-2 shadow-lg transition shrink-0"
        >
          <Plus weight="bold" className="w-4 h-4" />
          <span>Add Member</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:min-w-0">
          <Search weight="bold" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-csi-muted" />
          <input
            type="text"
            placeholder="Search members by name, role, class..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-2.5 rounded-xl bg-csi-field border border-csi-border text-[15px] text-csi-ink focus:outline-none focus:border-csi-focus placeholder:text-csi-muted font-medium"
          />
        </div>

        {/* Domain Filter */}
        <div className="flex max-w-full flex-wrap items-center gap-3 sm:shrink-0">
          <select
            data-filtered={filterDomain !== "all"}
            value={filterDomain}
            onChange={(e) => setFilterDomain(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-csi-field border border-csi-border text-[15px] text-csi-ink focus:outline-none focus:border-csi-focus font-medium"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <span className="text-sm text-csi-muted font-mono whitespace-nowrap">
            {filtered.length} of {membersList.length} members
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="csi-panel roster-surface border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-csi-border bg-csi-heading text-csi-muted text-sm font-bold">
                <th className="px-4 py-4">MEMBER NAME</th>
                <th className="px-4 py-4">ROLE &amp; DOMAIN</th>
                <th className="px-4 py-4">CLASS</th>
                <th className="px-4 py-4">CLASSIFICATION</th>
                <th className="px-4 py-4">ASSIGNMENTS</th>
                <th className="px-4 py-4">STATUS</th>
                <th className="px-4 py-4 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-csi-border text-[15px]">
              {filtered.map((member, idx) => {
                const domainStyle = domainColors[member.domain] || "text-csi-muted";
                const typeInfo = memberTypeLabel[member.member_type] || memberTypeLabel.new_coordinator;
                return (
                  <tr
                    key={member.id}
                    className={`hover:bg-csi-raised transition ${
                      idx % 2 === 0 ? "bg-csi-dense" : "bg-csi-heading"
                    }`}
                  >
                    <td className="px-4 py-3.5 font-medium text-csi-ink text-[15px]">
                      {member.name}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="text-csi-ink font-semibold text-[15px]">{member.role}</span>
                        <span className={`text-xs font-medium ${domainStyle}`}>
                          {member.domain}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-csi-ink text-sm font-mono whitespace-nowrap">
                        {member.class_batch}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs px-2 py-1 rounded-md font-bold whitespace-nowrap ${typeInfo.class}`}>
                        {typeInfo.text}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-medium whitespace-nowrap text-[15px] ${member.events_coordinated_count === 0 ? "text-csi-muted" : "text-csi-ink"}`}>
                        <strong className="assignment-count">{member.events_coordinated_count}</strong> event(s)
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {member.is_active ? (
                        <span className="roster-status state-active border text-xs px-3 py-1 rounded-full font-bold">
                          Active
                        </span>
                      ) : (
                        <span className="roster-status state-closed border text-xs px-3 py-1 rounded-full font-bold">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          title="Edit member"
                          className="p-2 rounded-lg bg-csi-glass hover:bg-csi-raised text-csi-ink border border-csi-border transition"
                        >
                          <Pencil weight="bold" className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          title="Remove member"
                          className="p-2 rounded-lg bg-csi-field hover:bg-csi-raised text-csi-danger border border-csi-border transition"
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

      {/* Add / Edit Member Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-csi-veil px-4">
          <div className="csi-panel w-full max-w-lg rounded-2xl bg-csi-surface border border-csi-border p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-csi-ink">
                {editingMember ? "Edit Member" : "Add New Member"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-csi-muted hover:text-csi-ink hover:bg-csi-glass transition"
              >
                <X weight="bold" className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Role</label>
                  <input
                    type="text"
                    required
                    value={formState.role}
                    onChange={(e) => setFormState({ ...formState, role: e.target.value })}
                    placeholder="e.g. Operations Lead"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Domain</label>
                  <select
                    value={formState.domain}
                    onChange={(e) => setFormState({ ...formState, domain: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus"
                  >
                    {DOMAIN_OPTIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Class / Semester</label>
                  <input
                    type="text"
                    required
                    value={formState.class_batch}
                    onChange={(e) => setFormState({ ...formState, class_batch: e.target.value })}
                    placeholder="e.g. S6 CS A"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Classification</label>
                  <select
                    value={formState.member_type}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        member_type: e.target.value as "old_coordinator" | "new_coordinator",
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus"
                  >
                    <option value="old_coordinator">Old Coordinator</option>
                    <option value="new_coordinator">New Coordinator</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold uppercase text-csi-muted mb-1">Events Coordinated</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.events_coordinated_count}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        events_coordinated_count: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-csi-field border border-csi-border text-sm text-csi-ink focus:outline-none focus:border-csi-focus"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-csi-ink mt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.is_active}
                    onChange={(e) => setFormState({ ...formState, is_active: e.target.checked })}
                    className="w-4 h-4 accent-csi-focus"
                  />
                  <span>Active Member</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-csi-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-csi-glass hover:bg-csi-raised text-csi-ink text-sm font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-csi-brand text-sm font-bold transition"
                >
                  {editingMember ? "Save Changes" : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
