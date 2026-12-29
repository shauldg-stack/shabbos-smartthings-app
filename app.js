// Contact form key from https://web3forms.com (messages go to the email used to create it).
// This key is meant to be public; it only allows sending to your inbox.
const WEB3FORMS_KEY = '049db620-20f8-45fc-8d7a-2517be5ddd33';

const $ = id => document.getElementById(id);
$('year').textContent = new Date().getFullYear();

// --- Zmanim, from hebcal.com ---
async function showTimes(geonameid) {
  const box = $('times');
  box.textContent = 'Loading candle lighting times…';
  try {
    const res = await fetch(`https://www.hebcal.com/shabbat?cfg=json&geonameid=${geonameid}&M=on`);
    if (!res.ok) throw new Error(res.status);
    const { items } = await res.json();
    if (geonameid !== $('city').value) return; // a newer choice is loading
    const rows = items.filter(i => i.category === 'candles' || i.category === 'havdalah');
    box.replaceChildren(...rows.map(i => {
      const span = document.createElement('span');
      const b = document.createElement('b');
      // Read the clock time as written, so it stays in the city's own time zone.
      const [h, m] = i.date.slice(11, 16).split(':').map(Number);
      b.textContent = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
      const day = new Date(i.date.slice(0, 10) + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      span.append(`${i.category === 'candles' ? 'Candle lighting' : 'Havdalah'} ${day} `, b);
      return span;
    }));
  } catch {
    box.textContent = 'Times are unavailable right now.';
  }
}
$('city').addEventListener('change', e => showTimes(e.target.value));
showTimes($('city').value);

// Buttons with data-type preselect who the enquiry is for.
document.querySelectorAll('[data-type]').forEach(a =>
  a.addEventListener('click', () => { $('form').elements.type.value = a.dataset.type; }));

// --- Contact form: report success only when the service confirms it ---
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const status = $('status');
  const say = (text, kind = '') => { status.textContent = text; status.className = kind; };

  if (!form.reportValidity()) return;
  if (!WEB3FORMS_KEY) return say('This form is not connected yet, so your message was not sent.', 'err');

  const button = form.querySelector('button');
  button.disabled = true;
  say('Sending…');
  try {
    const data = Object.fromEntries(new FormData(form));
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, access_key: WEB3FORMS_KEY, subject: `New consultation request (${data.type}): ${data.name}`, from_name: 'SmartShabbat website' })
    });
    const out = await res.json();
    if (!res.ok || !out.success) throw new Error(out.message);
    form.reset();
    say('Thank you. Your request was sent.', 'ok');
  } catch (err) {
    console.warn('Contact form failed:', err);
    say('Your message was not sent. Please try again in a few minutes.', 'err');
  } finally {
    button.disabled = false;
  }
});
