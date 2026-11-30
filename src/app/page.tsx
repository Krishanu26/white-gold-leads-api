const endpoints = [
  ["POST", "/api/leads", "Create a lead"],
  ["GET", "/api/leads", "List leads with filters and pagination"],
  ["GET", "/api/leads/:id", "Get one lead and its notes"],
  ["PATCH", "/api/leads/:id", "Change status and/or add a note"]
];

export default function Home() {
  return (
    <main>
      <p><strong>WHITE &amp; GOLD AI SOLUTIONS · SOFTWARE DEVELOPER ASSESSMENT</strong></p>
      <h1>Real Estate Leads API</h1>
      <p>
        The service is deployed as a REST API. All API requests require an
        <code> x-api-key </code> header. The server stores lead records and agent
        notes in Supabase PostgreSQL.
      </p>
      <div className="endpoint-list">
        {endpoints.map(([method, path, description]) => (
          <div className="endpoint" key={`${method}-${path}`}>
            <span className="method">{method}</span>
            <code>{path}</code>
            <span>{description}</span>
          </div>
        ))}
      </div>
      <p>
        See the public GitHub repository README for request examples, setup
        instructions, validation rules and status-transition assumptions.
      </p>
    </main>
  );
}
