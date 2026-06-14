import { colors, fonts } from '@liaison/ui/tokens';
import { useState } from 'react';
import { trpc } from '../trpc';

const CSV_PLACEHOLDER = `family_name,parent_full_name,parent_email,child_first_name,child_last_name,class_label
Famille Nguyen,Linh Nguyen,linh@example.com,Kim,Nguyen,CM1 A
Famille Nguyen,Linh Nguyen,linh@example.com,Tom,Nguyen,6ᵉ B`;

/** Phase 2.4 — minimal invite issue + CSV roster import. The full Familles
 *  table (engagement states, search, bulk actions) lands in Phase 6. */
export function Invitations() {
  const utils = trpc.useUtils();
  const families = trpc.families.listForInvite.useQuery();
  const list = trpc.invitations.list.useQuery();

  function refresh() {
    void utils.invitations.list.invalidate();
    void utils.families.listForInvite.invalidate();
  }

  return (
    <div style={{ maxWidth: 760 }}>
      <h1 style={{ fontSize: 24, margin: '0 0 6px' }}>Invitations</h1>
      <p style={{ color: colors.muted, margin: '0 0 24px' }}>
        Émettez une invitation pour une famille pré-rattachée, ou importez un roster CSV.
      </p>

      <IssueForm families={families.data ?? []} onIssued={refresh} />
      <ImportForm onImported={refresh} />

      <h2 style={{ fontSize: 16, margin: '28px 0 12px' }}>
        Invitations émises {list.data && `(${list.data.length})`}
      </h2>
      <div style={cardStyle}>
        {!list.data?.length ? (
          <p style={{ color: colors.muted, margin: 0 }}>Aucune invitation pour l'instant.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: colors.muted, fontSize: 12 }}>
                <Th>Code</Th>
                <Th>Famille</Th>
                <Th>Parent</Th>
                <Th>Email</Th>
                <Th>Statut</Th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((inv) => (
                <tr key={inv.id} style={{ borderTop: `1px solid ${colors.border}` }}>
                  <Td mono>{inv.code}</Td>
                  <Td>{inv.familyName}</Td>
                  <Td>{inv.parentFullName}</Td>
                  <Td>{inv.email ?? '—'}</Td>
                  <Td>
                    <StatusBadge status={inv.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function IssueForm({
  families,
  onIssued,
}: {
  families: { id: string; name: string; childCount: number; inviteStatus: string | null }[];
  onIssued: () => void;
}) {
  const [familyId, setFamilyId] = useState('');
  const [parentFullName, setParentFullName] = useState('');
  const [email, setEmail] = useState('');
  const issue = trpc.invitations.issue.useMutation({
    onSuccess: () => {
      onIssued();
      setParentFullName('');
      setEmail('');
      setFamilyId('');
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        issue.mutate({ familyId, parentFullName, email: email || undefined });
      }}
      style={{ ...cardStyle, marginBottom: 16 }}
    >
      <h2 style={{ fontSize: 16, margin: '0 0 14px' }}>Émettre une invitation</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>
          <span style={labelStyle}>Famille</span>
          <select
            value={familyId}
            onChange={(e) => setFamilyId(e.target.value)}
            required
            style={inputStyle}
          >
            <option value="">Choisir…</option>
            {families.map((f) => (
              <option key={f.id} value={f.id} disabled={f.inviteStatus === 'accepted'}>
                {f.name} · {f.childCount} enfant{f.childCount > 1 ? 's' : ''}
                {f.inviteStatus ? ` · ${f.inviteStatus}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span style={labelStyle}>Nom du parent</span>
          <input
            value={parentFullName}
            onChange={(e) => setParentFullName(e.target.value)}
            required
            style={inputStyle}
          />
        </label>
      </div>
      <label style={{ display: 'block', marginTop: 12 }}>
        <span style={labelStyle}>Email (optionnel)</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
      </label>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14 }}>
        <button type="submit" disabled={issue.isPending} style={buttonStyle}>
          {issue.isPending ? '…' : 'Émettre le code'}
        </button>
        {issue.data && (
          <span style={{ fontSize: 14 }}>
            Code : <strong style={{ fontFamily: fonts.mono }}>{issue.data.code}</strong>
          </span>
        )}
        {issue.error && <span style={{ color: colors.alert, fontSize: 13 }}>{issue.error.message}</span>}
      </div>
    </form>
  );
}

function ImportForm({ onImported }: { onImported: () => void }) {
  const [csv, setCsv] = useState('');
  const importCsv = trpc.families.importCsv.useMutation({ onSuccess: onImported });

  return (
    <div style={cardStyle}>
      <h2 style={{ fontSize: 16, margin: '0 0 14px' }}>Importer un CSV</h2>
      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        placeholder={CSV_PLACEHOLDER}
        rows={5}
        style={{ ...inputStyle, fontFamily: fonts.mono, fontSize: 12, resize: 'vertical' }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
        <button
          onClick={() => importCsv.mutate({ csv })}
          disabled={importCsv.isPending || !csv.trim()}
          style={buttonStyle}
        >
          {importCsv.isPending ? '…' : 'Importer'}
        </button>
        {importCsv.error && (
          <span style={{ color: colors.alert, fontSize: 13 }}>{importCsv.error.message}</span>
        )}
      </div>

      {importCsv.data && (
        <div style={{ marginTop: 14, fontSize: 14 }}>
          <p style={{ margin: '0 0 8px' }}>
            {importCsv.data.families.length} famille(s), {importCsv.data.childrenCreated} enfant(s)
            importé(s).
          </p>
          {importCsv.data.families.map((f) => (
            <div key={f.code} style={{ color: colors.muted }}>
              {f.family} → <strong style={{ fontFamily: fonts.mono, color: colors.ink }}>{f.code}</strong>
            </div>
          ))}
          {importCsv.data.warnings.map((w, i) => (
            <div key={i} style={{ color: colors.alert, fontSize: 13 }}>
              ⚠ {w}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = { pending: colors.muted, accepted: colors.presence, expired: colors.alert };
  return (
    <span style={{ color: map[status] ?? colors.muted, fontWeight: 600, fontSize: 13 }}>{status}</span>
  );
}

const Th = ({ children }: { children: React.ReactNode }) => (
  <th style={{ padding: '6px 8px', fontWeight: 600 }}>{children}</th>
);
const Td = ({ children, mono = false }: { children: React.ReactNode; mono?: boolean }) => (
  <td style={{ padding: '10px 8px', fontFamily: mono ? fonts.mono : fonts.sans }}>{children}</td>
);

const cardStyle: React.CSSProperties = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 14,
  padding: 20,
};
const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: colors.muted,
  marginBottom: 6,
};
const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 11px',
  borderRadius: 9,
  border: `1px solid ${colors.border}`,
  fontSize: 14,
  fontFamily: fonts.sans,
  background: colors.surface,
};
const buttonStyle: React.CSSProperties = {
  padding: '9px 16px',
  borderRadius: 9,
  border: 'none',
  background: colors.brand,
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  fontFamily: fonts.sans,
  cursor: 'pointer',
};
