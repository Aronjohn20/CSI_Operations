"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, UserCheck, Calendar, Check, ArrowRight, ArrowLeft } from "lucide-react";
import { Member, BRANCHES } from "@/lib/types";
import { getStoredMembers, saveNewEvent } from "@/lib/eventsStorage";

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEventCreated?: (newEventId: string) => void;
}

export default function CreateEventModal({ isOpen, onClose, onEventCreated }: CreateEventModalProps) {
  const router = useRouter();
  const members: Member[] = getStoredMembers();

  // Wizard Step: 1 = Event Details, 2 = Coordinator Allocation
  const [step, setStep] = useState<1 | 2>(1);

  // Form states
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [timeStart, setTimeStart] = useState("01:30 PM");
  const [timeEnd, setTimeEnd] = useState("04:30 PM");
  const [mode, setMode] = useState<"Offline" | "Online">("Offline");
  const [venue, setVenue] = useState("");
  const [targetBranches, setTargetBranches] = useState<string[]>([...BRANCHES]);
  const [briefDescription, setBriefDescription] = useState("");
  const [requiredCoordinators, setRequiredCoordinators] = useState(2);
  const [selectedCoordinators, setSelectedCoordinators] = useState<string[]>([]);
  const [coordSearch, setCoordSearch] = useState("");

  if (!isOpen) return null;

  const handleClose = () => {
    setStep(1);
    onClose();
  };

  // Branch Selection
  const toggleBranch = (branch: string) => {
    if (targetBranches.includes(branch)) {
      setTargetBranches(targetBranches.filter((b) => b !== branch));
    } else {
      setTargetBranches([...targetBranches, branch]);
    }
  };

  const selectAllBranches = () => {
    if (targetBranches.length === BRANCHES.length) {
      setTargetBranches([]);
    } else {
      setTargetBranches([...BRANCHES]);
    }
  };

  // Coordinator Selection
  const toggleCoordinator = (name: string) => {
    if (selectedCoordinators.includes(name)) {
      setSelectedCoordinators(selectedCoordinators.filter((c) => c !== name));
    } else {
      if (selectedCoordinators.length >= requiredCoordinators) {
        return;
      }
      setSelectedCoordinators([...selectedCoordinators, name]);
    }
  };

  const filteredMembers = members.filter((m) =>
    m.name.toLowerCase().includes(coordSearch.toLowerCase()) ||
    m.domain.toLowerCase().includes(coordSearch.toLowerCase()) ||
    m.class_batch.toLowerCase().includes(coordSearch.toLowerCase())
  );
  const sortedMembers = [...filteredMembers].sort((a, b) => a.events_coordinated_count - b.events_coordinated_count);

  const goToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim() || !eventDate || !venue.trim()) {
      alert("Please enter Event Name, Date, and Venue before proceeding.");
      return;
    }
    if (!mode) {
      alert("Please select Event Mode (Offline or Online).");
      return;
    }
    setStep(2);
  };

  const handleFinalSubmit = () => {
    const created = saveNewEvent({
      event_name: eventName,
      event_date: eventDate,
      time_start: timeStart,
      time_end: timeEnd,
      mode,
      venue,
      target_branches: targetBranches.length > 0 ? targetBranches : [...BRANCHES],
      faculty_in_charge: "Dr. Tripti C (Faculty Coordinator)",
      brief_description: briefDescription,
      status: "confirmed",
      required_coordinators: requiredCoordinators,
      assigned_coordinators: selectedCoordinators,
    });

    handleClose();
    if (onEventCreated) {
      onEventCreated(created.id);
    }
    router.push(`/events/${created.id}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-csi-veil backdrop-blur-md overflow-y-auto">
      <div className="csi-night event-form-shell csi-panel border w-full max-w-4xl overflow-hidden max-h-[92dvh] flex flex-col text-csi-ink">
        {/* Header with Step Indicator */}
        <div className="px-4 py-3 sm:px-7 sm:py-5 border-b border-csi-border flex items-center justify-between">
          <div className="flex items-center min-w-0 gap-2 sm:gap-3.5">
            <div className="shrink-0 w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-csi-brand text-csi-link flex items-center justify-center font-bold">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1 sm:gap-3">
                <h2 className="text-xl font-bold text-csi-ink tracking-wide">
                  Create Event Container
                </h2>
                <span className="text-xs px-3 py-1 rounded-full font-bold bg-csi-field text-csi-link border border-csi-border">
                  Step {step} of 2: {step === 1 ? "Event Details" : "Coordinator Allocation"}
                </span>
              </div>
              <p className="text-sm text-csi-muted mt-0.5">
                {step === 1 ? "Enter the event details" : `Assign coordinators from the ${members.length}-member roster`}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close event form"
            className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-csi-muted hover:text-csi-ink hover:bg-csi-glass transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* STEP 1: EVENT DETAILS ONLY */}
        {step === 1 && (
          <form onSubmit={goToStep2} className="p-4 sm:p-7 overflow-y-auto space-y-6 flex-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[18px] font-bold text-csi-ink mb-2">
                  Event Name <span className="text-csi-danger font-extrabold">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NextGen Web & AI Hackathon"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus focus:ring-1 focus:ring-csi-focus transition placeholder:text-csi-muted font-medium"
                />
              </div>

              <div>
                <label className="block text-[18px] font-bold text-csi-ink mb-2">
                  Event Date <span className="text-csi-danger font-extrabold">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus focus:ring-1 focus:ring-csi-focus transition font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Mode is Required */}
              <div>
                <label className="block text-[18px] font-bold text-csi-ink mb-2">
                  Mode <span className="text-csi-danger font-extrabold">*</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5 bg-csi-field p-1.5 rounded-xl border border-csi-border">
                  <button
                    type="button"
                    aria-pressed={mode === "Offline"}
                    onClick={() => setMode("Offline")}
                    className={`py-2 text-[18px] font-bold rounded-lg transition ${
                      mode === "Offline"
                        ? "csi-control csi-control--lime"
                        : "csi-control bg-csi-surface text-csi-muted hover:text-csi-ink"
                    }`}
                  >
                    Offline
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "Online"}
                    onClick={() => setMode("Online")}
                    className={`py-2 text-[18px] font-bold rounded-lg transition ${
                      mode === "Online"
                        ? "csi-control csi-control--lime"
                        : "csi-control bg-csi-surface text-csi-muted hover:text-csi-ink"
                    }`}
                  >
                    Online
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[18px] font-bold text-csi-ink mb-2">
                  Venue / Platform <span className="text-csi-danger font-extrabold">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={mode === "Offline" ? "e.g. Seminar Hall 1" : "e.g. Google Meet Link"}
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus transition placeholder:text-csi-muted font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[18px] font-bold text-csi-ink mb-2">Start Time</label>
                  <input
                    type="text"
                    value={timeStart}
                    onChange={(e) => setTimeStart(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[18px] font-bold text-csi-ink mb-2">End Time</label>
                  <input
                    type="text"
                    value={timeEnd}
                    onChange={(e) => setTimeEnd(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Target Audience: 9 Branches */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[18px] font-bold text-csi-ink">
                  Eligible Branches
                </label>
                <button
                  type="button"
                  onClick={selectAllBranches}
                  className="text-sm text-csi-link hover:text-csi-ink font-bold underline"
                >
                  {targetBranches.length === BRANCHES.length ? "Deselect All" : "Select All 9 Branches"}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
                {BRANCHES.map((branch) => {
                  const isSelected = targetBranches.includes(branch);
                  return (
                    <button
                      key={branch}
                      aria-pressed={isSelected}
                      type="button"
                      onClick={() => toggleBranch(branch)}
                      className={`py-2 px-2 rounded-xl border text-[18px] font-bold transition flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? "csi-control csi-control--lime"
                          : "bg-csi-dense border-csi-border text-csi-muted hover:border-csi-shine hover:text-csi-ink"
                      }`}
                    >
                      <span>{branch}</span>
                      {isSelected && <Check className="w-4 h-4 text-csi-link" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brief Description */}
            <div>
              <label className="block text-[18px] font-bold text-csi-ink mb-2">Brief Summary / Info</label>
              <textarea
                rows={3}
                placeholder="Give a concise summary of what participants will accomplish in this event..."
                value={briefDescription}
                onChange={(e) => setBriefDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus placeholder:text-csi-muted resize-none font-medium leading-relaxed"
              />
            </div>

            {/* Step 1 Actions */}
            <div className="pt-5 border-t border-csi-border flex flex-wrap gap-2 items-center justify-between">
              <button
                type="button"
                onClick={handleClose}
                className="csi-control form-back px-5 py-3 text-[18px] font-bold text-csi-ink transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="csi-control csi-control--lime px-6 py-3 font-bold transition flex items-center gap-2"
              >
                <span>Next: Allocate Coordinators</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: COORDINATOR ALLOCATION ONLY */}
        {step === 2 && (
          <div className="p-4 sm:p-7 overflow-y-auto space-y-6 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-csi-border pb-4">
              <div>
                <h3 className="text-xl font-bold text-csi-ink flex items-center gap-2">
                  <UserCheck className="w-6 h-6 text-csi-link" />
                  Coordinator Allocation Roster
                </h3>
                <p className="text-sm text-csi-muted mt-0.5">
                  Light Workload indicates fewer past assignments.
                </p>
              </div>

              <div className="flex flex-wrap max-w-full items-center gap-2 self-start sm:self-auto bg-csi-field p-2.5 rounded-xl border border-csi-border">
                <span className="text-sm text-csi-muted font-bold">Required:</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={requiredCoordinators}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setRequiredCoordinators(val);
                    if (selectedCoordinators.length > val) {
                      setSelectedCoordinators(selectedCoordinators.slice(0, val));
                    }
                  }}
                  className="w-14 px-2 py-1 rounded-lg bg-csi-field focus:border-csi-focus border border-csi-border text-[18px] text-csi-ink text-center font-bold focus:outline-none"
                />
                <span
                  className={`text-sm px-2 py-1 rounded-lg font-bold ${
                    selectedCoordinators.length === requiredCoordinators
                      ? "state-completed border"
                      : "state-pending border"
                  }`}
                >
                  {selectedCoordinators.length} of {requiredCoordinators} Selected
                </span>
              </div>
            </div>

            {/* Coordinator Search */}
            <input
              type="text"
              placeholder="Search coordinator by name, domain, or class..."
              value={coordSearch}
              onChange={(e) => setCoordSearch(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-csi-field border border-csi-border text-[18px] text-csi-ink focus:outline-none focus:border-csi-focus placeholder:text-csi-muted font-medium"
            />

            {/* Coordinator grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 max-h-72 overflow-y-auto p-2 border border-csi-border rounded-xl bg-csi-field">
              {sortedMembers.map((member) => {
                const isSelected = selectedCoordinators.includes(member.name);
                const isFairChoice = member.events_coordinated_count <= 1;

                return (
                  <div
                    key={member.id}
                    data-selected={isSelected}
                    onClick={() => toggleCoordinator(member.name)}
                    className={`coordinator-option p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between ${
                      isSelected
                        ? "bg-csi-raised border-csi-focus text-csi-ink"
                        : "bg-csi-surface border-csi-border hover:border-csi-shine text-csi-ink hover:bg-csi-raised"
                    }`}
                  >
                    <div className="space-y-1 min-w-0 break-words flex-1 pr-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[18px] font-bold text-csi-ink">{member.name}</span>
                        {isFairChoice && (
                          <span className="text-xs px-2 py-0.5 bg-csi-field text-csi-positive rounded-md font-bold border border-csi-border">
                            Light Workload
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-csi-muted">{member.role} • {member.class_batch}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-csi-link font-bold px-2 py-0.5 bg-csi-field rounded">
                          {member.domain}
                        </span>
                        <span className="text-xs text-csi-muted font-mono">
                          <strong className="assignment-count">{member.events_coordinated_count}</strong> past event(s)
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                        isSelected
                          ? "state-active"
                          : "border-csi-border text-transparent"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Step 2 Actions */}
            <div className="pt-5 border-t border-csi-border flex flex-wrap gap-2 items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="csi-control form-back px-5 py-3 text-[18px] font-bold text-csi-ink transition flex items-center gap-2"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Event Details</span>
              </button>

              <button
                type="button"
                onClick={handleFinalSubmit}
                className="csi-control csi-control--lime px-6 py-3 font-bold transition flex items-center gap-2"
              >
                <span>Create Event &amp; Open Container</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
