
export function TicketStub({ icon, code, notchBg = "#FFF6E7" }) {
  return (
    <div className="ticket-stub" style={{ "--notch-bg": notchBg }}>
      <div className="ticket-stub-tab">{icon}</div>
      <div className="ticket-stub-body edu-flex edu-items-center edu-justify-center">
        <span className="edu-font-mono edu-text-2xl edu-sm-text-3xl edu-tracking-0-3em edu-text-ink edu-font-bold">{code}</span>
      </div>
    </div>
  );
}
