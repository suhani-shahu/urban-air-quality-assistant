import { COMMUTES, COOKING_FUELS, OUTDOOR_SLOTS } from '../air/profile.js'

const MEMBERS = [
  ['children', 'Children under 12'],
  ['olderAdults', 'Adults over 60'],
  ['heartLung', 'Someone with a heart or lung condition'],
  ['purifier', 'We have an air purifier at home'],
]

function Select({ id, label, value, options, onChange }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function ProfileFields({ profile, onChange }) {
  const set = (key, value) => onChange({ ...profile, [key]: value })
  return (
    <section aria-labelledby="household-heading" className="panel">
      <h2 id="household-heading">Your household</h2>
      <p className="hint">
        These answers stay in your browser tab and are not saved.
      </p>
      <fieldset>
        <legend>Tick what applies</legend>
        {MEMBERS.map(([key, label]) => (
          <div className="check" key={key}>
            <input
              id={`profile-${key}`}
              type="checkbox"
              checked={profile[key]}
              onChange={(e) => set(key, e.target.checked)}
            />
            <label htmlFor={`profile-${key}`}>{label}</label>
          </div>
        ))}
      </fieldset>
      <Select
        id="profile-commute"
        label="How do you usually get around?"
        value={profile.commute}
        options={COMMUTES}
        onChange={(v) => set('commute', v)}
      />
      <Select
        id="profile-slot"
        label="When are you usually outdoors?"
        value={profile.slot}
        options={OUTDOOR_SLOTS}
        onChange={(v) => set('slot', v)}
      />
      <Select
        id="profile-cooking"
        label="What do you cook with?"
        value={profile.cooking}
        options={COOKING_FUELS}
        onChange={(v) => set('cooking', v)}
      />
    </section>
  )
}
