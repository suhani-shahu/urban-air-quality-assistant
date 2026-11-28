export default function NoteCard({ state, note }) {
  return (
    <section aria-labelledby="note-heading" className="panel note">
      <h2 id="note-heading">A note for your household</h2>
      <p role="status" className="status-line">
        {state === 'loading' && 'Writing a personal note…'}
        {state === 'unavailable' &&
          'The AI note is not available right now. The plan above does not depend on it.'}
      </p>
      {state === 'ready' && note && (
        <>
          <p className="note-headline">{note.headline}</p>
          <p>{note.summary}</p>
          <ul className="actions">
            {note.tips.map((tip) => (
              <li key={tip.title}>
                <h3>{tip.title}</h3>
                <p>{tip.detail}</p>
              </li>
            ))}
          </ul>
          <p className="hint">
            Written by AI from the numbers above and checked automatically. Not
            medical advice.
          </p>
        </>
      )}
    </section>
  )
}
