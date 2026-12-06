'use server'
import { revalidatePath } from 'next/cache'
import { accountAlias, usernameHint, usernameOf, validPassword } from '@/lib/accounts'
import { isId, type ActionResult } from '@/lib/operations'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

const passwordMessage = 'Mật khẩu cần ít nhất 12 ký tự và tối đa 72 byte.'
const ownerMessage = 'Chỉ chủ cửa hàng được quản lý tài khoản.'

async function teamAdmin() {
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return null
  const { data: owner } = await client.rpc('is_shop_owner')
  return owner === true ? client : null
}

export async function changePassword(_: ActionResult, form: FormData): Promise<ActionResult> {
  const current = form.get('current')
  const password = form.get('password')
  if (typeof current !== 'string' || !current || typeof password !== 'string' || !validPassword(password)) {
    return { error: passwordMessage }
  }
  if (password !== form.get('confirmation')) return { error: 'Xác nhận mật khẩu mới chưa khớp.' }

  const client = await createClient()
  const { data: member } = await client.rpc('is_shop_member')
  if (member !== true) return { error: 'Tài khoản chưa có quyền truy cập. Vui lòng đăng nhập lại.' }
  const { error } = await client.auth.updateUser({ password, current_password: current })
  if (error) return { error: 'Chưa đổi được mật khẩu. Hãy kiểm tra mật khẩu hiện tại và thử lại.' }
  return { saved: 'Đã đổi mật khẩu.' }
}

export async function createStaff(_: ActionResult, form: FormData): Promise<ActionResult> {
  if (!await teamAdmin()) return { error: ownerMessage }
  const username = usernameOf(form.get('username'))
  const fullName = form.get('full_name')
  const password = form.get('password')
  if (!username) return { error: 'Tên tài khoản chưa hợp lệ. ' + usernameHint }
  if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 80) {
    return { error: 'Nhập tên hiển thị có tối đa 80 ký tự.' }
  }
  if (typeof password !== 'string' || !validPassword(password)) return { error: passwordMessage }

  try {
    const { error } = await createAdminClient().auth.admin.createUser({
      email: accountAlias(username),
      password,
      email_confirm: true,
      app_metadata: { shop_username: username },
      user_metadata: { full_name: fullName.trim() },
    })
    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') return { error: 'Tên tài khoản đã được sử dụng.' }
    if (error) return { error: 'Chưa tạo được tài khoản. Vui lòng thử lại.' }
    revalidatePath('/account')
    return { saved: 'Đã thêm tài khoản ' + username + '.' }
  } catch {
    return { error: 'Chưa tạo được tài khoản. Vui lòng thử lại.' }
  }
}

export async function setStaffActive(id: string, active: boolean): Promise<ActionResult> {
  if (typeof id !== 'string' || !isId(id) || typeof active !== 'boolean') return { error: 'Thông tin tài khoản chưa hợp lệ.' }
  const client = await teamAdmin()
  if (!client) return { error: ownerMessage }
  const { error } = await client.rpc('set_staff_active', { p_staff_id: id, p_active: active })
  if (error) return { error: 'Chưa cập nhật được tài khoản nhân viên.' }
  revalidatePath('/account')
  return { saved: active ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.' }
}

export async function resetStaffPassword(id: string, _: ActionResult, form: FormData): Promise<ActionResult> {
  if (typeof id !== 'string' || !isId(id)) return { error: 'Thông tin tài khoản chưa hợp lệ.' }
  const client = await teamAdmin()
  if (!client) return { error: ownerMessage }
  const password = form.get('password')
  if (typeof password !== 'string' || !validPassword(password)) return { error: passwordMessage }
  const { data: staff } = await client.from('profiles').select('id').eq('id', id).eq('role', 'staff').maybeSingle()
  if (!staff) return { error: 'Không tìm thấy tài khoản nhân viên.' }
  try {
    const { error } = await createAdminClient().auth.admin.updateUserById(id, { password })
    if (!error) return { saved: 'Đã đặt mật khẩu mới.' }
  } catch {
    return { error: 'Chưa đặt được mật khẩu. Vui lòng thử lại.' }
  }
  return { error: 'Chưa đặt được mật khẩu. Vui lòng thử lại.' }
}
