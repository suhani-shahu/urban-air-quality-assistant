export default function PlanSections({ plan }) {
  return (
    <div className="plan">
      {plan.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`plan-${section.id}`}
          className="panel"
        >
          <h2 id={`plan-${section.id}`}>{section.title}</h2>
          <ul className="actions">
            {section.actions.map((action) => (
              <li key={action.id}>
                <h3>{action.title}</h3>
                <p>{action.detail}</p>
                <p className="impact">
                  <strong>Impact:</strong> {action.impact}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
