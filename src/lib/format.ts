import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(utc);
dayjs.extend(relativeTime);

// Ghana time is UTC.
export const mask = (n: string | null) => (!n ? '—' : n.replace(/^(\+233)(\d{2})(\d{3})(\d{4})$/, '$1 $2 *** $4'));
export const ghanaTime = (iso: string) => dayjs(iso).utc().format('D MMM HH:mm');
export const ghanaClock = (iso: string) => dayjs(iso).utc().format('HH:mm:ss');
export const ago = (iso: string) => dayjs(iso).fromNow();
export const shortDate = (d: string) => dayjs(d).format('D MMM');
