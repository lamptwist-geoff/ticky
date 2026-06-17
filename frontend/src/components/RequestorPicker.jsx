import { Select } from './ui/select';
import { Input } from './ui/input';

// Pick an existing requestor or add a new one inline.
// `value` = { requestorId, newName, newEmail }; reports changes via onChange.
//   requestorId === ''        -> Unassigned
//   requestorId === '__new__' -> creating a new requestor (newName/newEmail)
//   requestorId === '<id>'    -> existing requestor
export default function RequestorPicker({ requestors, value, onChange }) {
  const isNew = value.requestorId === '__new__';

  return (
    <div className="space-y-2">
      <Select
        value={value.requestorId}
        onChange={(e) => onChange({ ...value, requestorId: e.target.value })}
      >
        <option value="">Unassigned</option>
        {requestors.map((r) => (
          <option key={r.id} value={String(r.id)}>
            {r.name}{r.company ? ` · ${r.company}` : ''}
          </option>
        ))}
        <option value="__new__">+ Add new requestor…</option>
      </Select>

      {isNew ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            placeholder="Name"
            value={value.newName}
            onChange={(e) => onChange({ ...value, newName: e.target.value })}
          />
          <Input
            type="email"
            placeholder="Email (optional)"
            value={value.newEmail}
            onChange={(e) => onChange({ ...value, newEmail: e.target.value })}
          />
        </div>
      ) : null}
    </div>
  );
}
