import lectures from './data/lectures.json';
import meets from './data/meets.json';
import donors from './data/donors-kmk.json';
import scholarships from './data/scholarships.json';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path = '') => `${base}/${path.replace(/^\//, '')}`;

/** Set to true on a test copy, so search engines do not list it. */
export const NOINDEX = false;

export const EMAIL = 'physicsalumnimcc@gmail.com';
export const PAY_URL = 'https://u.payu.in/PAYUMN/BIVnk4BSmIbQ';
export const MEET = {
  title: '9th Physics Alumni Meet',
  date: 'Saturday, January 30, 2027',
  venue: 'Martin Hall Auditorium, Madras Christian College',
  start: '2027-01-30T09:00:00+05:30',
  end: '2027-01-30T14:00:00+05:30',
};

const total = scholarships.reduce((s, y) => s + y.total, 0);
export const STATS = {
  donors: donors.length,
  lectures: lectures.length,
  meets: meets.length,
  students: scholarships.reduce((s, y) => s + y.bsc + y.msc, 0),
  total,
  lakh: `₹${Math.floor(total / 100000)}L+`,
};

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
