import { redirect } from 'next/navigation'
import { shopAccess } from '@/lib/insights/access'
import { PasswordForm } from './password-form'
import { StaffControls, StaffForm } from './staff-forms'
import './account.css'

export const metadata = { title:'Tài khoản' }

export default async function Account() {
  const access = await shopAccess()
  if (!access.ok && access.status === 503) throw new Error('Chưa tải được tài khoản.')
  if (!access.ok) redirect('/login')
  const { db, profile } = access

  const owner = profile.role === 'owner'
  const staff = owner
    ? await db.from('profiles').select('id,username,full_name,is_active').eq('role', 'staff').order('username')
    : null

  return <>
    <header className="page-head">
      <div><h1>{owner ? 'Quản lý tài khoản' : 'Tài khoản'}</h1>{profile.username && <p>Tên tài khoản của bạn: <strong>{profile.username}</strong></p>}</div>
    </header>
    <div className="account-forms">
      {owner && <StaffForm />}
      <PasswordForm />
    </div>
    {owner && <section className="panel account-team">
      <h2>Nhân viên</h2>
      {staff?.error ? <p role="alert" className="form-error">Chưa tải được danh sách nhân viên. Vui lòng thử lại.</p>
        : staff?.data?.length ? <div className="account-staff-list">
          {staff.data.map(person => {
            const name = person.username || person.full_name || 'Nhân viên'
            return <article className="account-staff" key={person.id}>
              <div><h3>{person.full_name || name}</h3>{person.username && <p className="muted">{person.username}</p>}</div>
              <span className={person.is_active ? 'badge' : 'badge account-locked'}>{person.is_active ? 'Đang hoạt động' : 'Đã khóa'}</span>
              <StaffControls id={person.id} name={name} active={person.is_active} />
            </article>
          })}
        </div>
        : <p className="muted">Chưa có tài khoản nhân viên.</p>}
    </section>}
  </>
}
