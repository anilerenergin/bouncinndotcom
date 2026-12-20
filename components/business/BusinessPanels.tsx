/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';
import s from './business.module.css';

/** Strings for the drawn panel mock-ups (messages: Business.panel). */
export type PanelCopy = Record<string, string> & { aud_chips: string[] };

const cx = (...names: Array<string | false | undefined>) => names.filter(Boolean).join(' ');
const accent = (color: string) => ({ '--c': color }) as CSSProperties;

const BARS = [20, 26, 30, 37, 76, 100, 53];

function Window({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={s.pn}>
      <div className={s.tb}>
        <span />
        <span />
        <span />
        <em>{label}</em>
      </div>
      <div className={s.bd}>{children}</div>
    </div>
  );
}

function Kpi({ color, label, value, sub, up }: { color?: string; label: string; value: string; sub?: string; up?: string }) {
  return (
    <div className={s.kpi} style={color ? accent(color) : undefined}>
      {up && <span className={s.up}>↗ {up}</span>}
      <small>{label}</small>
      <b>{value}</b>
      {sub && <i>{sub}</i>}
    </div>
  );
}

function Bars({ height }: { height?: number }) {
  return (
    <div className={s.bars} style={height ? { height } : undefined}>
      {BARS.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export function PushNotification({
  title,
  body,
  now,
  style,
  className,
}: {
  title: string;
  body: string;
  now: string;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <div className={cx(s.notif, className)} style={style}>
      <div className={s.h}>
        <i />
        BOUNCINN<em>{now}</em>
      </div>
      <b>{title}</b>
      <p>{body}</p>
    </div>
  );
}

/** Hero: overview dashboard. */
export function OverviewPanel({ p, demo }: { p: PanelCopy; demo: string }) {
  return (
    <Window label="BOUNCINN BUSINESS">
      <div className={s.ttl}>
        <div>
          <b>{p.overview}</b>
          <small>{p.overview_sub}</small>
        </div>
        <span className={s.btnr}>{p.download}</span>
      </div>
      <div className={s.kpis}>
        <Kpi color="#3b82f6" up="12%" label={p.guests} value="1.245" sub={p.guests_sub} />
        <Kpi color="#22c55e" up="5%" label={p.checkin} value="890" sub={p.checkin_sub} />
        <Kpi color="#FF3332" up="8%" label={p.fav} value="450" sub={p.fav_sub} />
        <Kpi color="#a855f7" up="15%" label={p.subs} value="120" sub={p.subs_sub} />
      </div>
      <div className={s.row2}>
        <div className={s.chart}>
          <b>{p.traffic}</b>
          <small>{p.traffic_sub}</small>
          <Bars />
        </div>
        <div className={s.mini}>
          <Kpi color="#3b82f6" label={p.top_age} value="25-34" />
          <Kpi color="#22c55e" label={p.first} value="320" />
          <Kpi color="#a855f7" label={p.repeat} value="570" />
          <Kpi color="#FF3332" label={p.noshow} value="112" />
        </div>
      </div>
      <span className={s.demo}>{demo}</span>
    </Window>
  );
}

/** A — analytics. */
export function AnalyticsPanel({ p, days, demo }: { p: PanelCopy; days: string[]; demo: string }) {
  return (
    <Window label={p.analytics}>
      <div className={s.ttl}>
        <div>
          <b>{p.traffic}</b>
          <small>{p.traffic_sub2}</small>
        </div>
        <span className={s.btnr}>PULSE ▾</span>
      </div>
      <div className={s.chart} style={{ marginTop: 12 }}>
        <Bars height={150} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 9, color: 'rgba(255,255,255,.35)' }}>
          {days.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
      </div>
      <div className={s.kpis}>
        <Kpi color="#3b82f6" label={p.top_age} value="25-34" />
        <Kpi color="#22c55e" label={p.first} value="320" />
        <Kpi color="#a855f7" label={p.repeat_short} value="570" />
        <Kpi label={p.noshow} value="112" />
      </div>
      <span className={s.demo}>{demo}</span>
    </Window>
  );
}

/** B — guest list. */
export function GuestListPanel({ p, demo }: { p: PanelCopy; demo: string }) {
  const rows = [
    { name: 'Ece Y.', img: 'avatar-15', st: s.ok, label: p.st_came, pr: 'Alex R.', ago: p.ago_now },
    { name: 'Mert K.', img: 'avatar-08', st: s.pd, label: p.st_wait, pr: 'Deniz A.', ago: p.ago_2 },
    { name: 'Selin T.', img: 'avatar-01', st: s.ok, label: p.st_ok, pr: 'Alex R.', ago: p.ago_5 },
  ];
  return (
    <Window label={p.gl_title}>
      <div className={s.ttl}>
        <div>
          <b>{p.gl_title}</b>
          <small>{p.gl_sub}</small>
        </div>
        <span className={s.btnr}>{p.gl_add}</span>
      </div>
      <div className={s.kpis}>
        <Kpi color="#3b82f6" label={p.total} value="2.540" sub={p.capacity} />
        <Kpi color="#22c55e" label={p.checkin} value="1.845" sub={p.arrival} />
        <Kpi color="#a855f7" label={p.invited} value="695" sub={p.pending_arrival} />
        <Kpi label={p.noshow} value="320" sub={p.noshow_rate} />
      </div>
      <div className={s.tbl}>
        <div className={cx(s.r, s.h)}>
          <span>{p.col_guest}</span>
          <span>{p.col_status}</span>
          <span>{p.col_pr}</span>
          <span>{p.col_req}</span>
        </div>
        {rows.map((row) => (
          <div key={row.name} className={s.r}>
            <span className={s.who}>
              <i>
                <img src={`/images/avatars/${row.img}.jpg`} alt="" />
              </i>
              {row.name}
            </span>
            <span>
              <span className={cx(s.st, row.st)}>{row.label}</span>
            </span>
            <span>{row.pr}</span>
            <span style={{ color: 'rgba(255,255,255,.45)' }}>{row.ago}</span>
          </div>
        ))}
      </div>
      <span className={s.demo}>{demo}</span>
    </Window>
  );
}

/** C — PR management. */
export function PrPanel({ p, demo }: { p: PanelCopy; demo: string }) {
  const cols = { gridTemplateColumns: '1.2fr 1.6fr .6fr' };
  const rows = [
    ['Alex R.', 82],
    ['Deniz A.', 74],
    ['Can B.', 51],
  ] as const;
  return (
    <Window label={p.pr_title}>
      <div className={s.ttl}>
        <div>
          <b>{p.pr_team}</b>
          <small>{p.pr_team_sub}</small>
        </div>
      </div>
      <div className={s.kpis} style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <Kpi color="#3b82f6" label={p.pr_count} value="12" sub={p.pr_count_sub} />
        <Kpi color="#f59e0b" label={p.pr_pending} value="3" sub={p.pr_pending_sub} />
        <Kpi color="#a855f7" label={p.pr_avg} value="%81,2" sub={p.pr_avg_sub} />
      </div>
      <div className={s.tbl}>
        <div className={cx(s.r, s.h)} style={cols}>
          <span>{p.col_pr}</span>
          <span>{p.col_conv}</span>
          <span>{p.col_rate}</span>
        </div>
        {rows.map(([name, rate]) => (
          <div key={name} className={s.r} style={cols}>
            <span className={s.who}>
              <i />
              {name}
            </span>
            <span className={s.pbar}>
              <span style={{ width: `${rate}%` }} />
            </span>
            <span>%{rate}</span>
          </div>
        ))}
      </div>
      <span className={s.demo}>{demo}</span>
    </Window>
  );
}

/** D — targeted push with live lock-screen preview. */
export function PushPanel({ p, title, body, now, demo }: { p: PanelCopy; title: string; body: string; now: string; demo: string }) {
  return (
    <Window label={p.push_tab}>
      <div className={s.pushwrap}>
        <div className={s.form}>
          <b style={{ fontSize: 14 }}>{p.new_campaign}</b>
          <div className={s.fl}>
            <small>{p.f_title}</small>
            <div>{title}</div>
          </div>
          <div className={s.fl}>
            <small>{p.f_desc}</small>
            <div>{body}</div>
          </div>
          <div className={s.fl}>
            <small>{p.f_aud}</small>
            <div className={s.chips} style={{ background: 'none', boxShadow: 'none', padding: 0 }}>
              {p.aud_chips.map((chip, i) => (
                <span key={chip} className={i < 2 ? s.on : undefined}>
                  {chip}
                </span>
              ))}
            </div>
          </div>
          <div className={s.fl}>
            <small>{p.f_tap}</small>
            <div>{p.tap_value}</div>
          </div>
        </div>
        <div className={s.lockp}>
          <div className={s.clk}>21:41</div>
          <div className={s.dt}>{p.lock_date}</div>
          <PushNotification title={title} body={body} now={now} />
        </div>
      </div>
      <span className={s.demo}>{demo}</span>
    </Window>
  );
}

// 7×7 QR-like pattern from the preview (1 = dark cell).
const QR = '1110111101100111101010011010111011001010111110101';

export function QrMock() {
  return (
    <div className={s.qr} aria-hidden>
      {QR.split('').map((cell, i) => (
        <i key={i} className={cell === '0' ? s.o : undefined} />
      ))}
    </div>
  );
}

export { s as businessStyles, cx, accent, Kpi };
