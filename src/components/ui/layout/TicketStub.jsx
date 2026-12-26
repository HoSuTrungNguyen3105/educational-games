
export function TicketStub({ icon, code, notchBg = "#FFF6E7" }) {
  return (
    <div className="ticket-stub" style={{ "--notch-bg": notchBg }}>
      <div className="ticket-stub-tab">{icon}</div>
      <div className="layout-ticket-stub__layout admin-flex-row ticket-stub-body">
        <span className="layout-ticket-stub__text">{code}</span>
      </div>
    </div>
  );
}
