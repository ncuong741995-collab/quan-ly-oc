import { dateKey, validDate, periodRange, type Period } from './summary'

export const periods = {day:'Ngày', week:'Tuần', month:'Tháng'}
export function reportPeriod(period?:string, date?:string) {
  const selected:Period = period==='week' || period==='day' ? period : 'month'
  const anchor=validDate(date) && date>='1900-01-01' && date<='9998-12-31' ? date : dateKey()
  return {period:selected,date:anchor,range:periodRange(selected,anchor)}
}
