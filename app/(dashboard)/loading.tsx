export default function DashboardLoading() {
  return <div className="dashboard-loading" role="status" aria-label="Đang tải trang">
    <div className="loading-heading" aria-hidden="true"/>
    <div className="panel loading-panel" aria-hidden="true">
      <span/><span/><span/>
    </div>
  </div>
}
