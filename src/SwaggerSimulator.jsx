import { useState, useRef } from "react";

// ─── SAMPLE DATA PRESETS ──────────────────────────────────────────────────────
const PRESETS = {
  student: {
    title: "Student Management API",
    version: "1.0.0",
    description: "CRUD operations for managing students in a university system.",
    baseUrl: "http://localhost:8080",
    tags: [{ name: "student", description: "Everything about Students" }],
    endpoints: [
      {
        id: "e1", method: "POST", path: "/students", tag: "student",
        summary: "Add a new student",
        description: "Creates a new student record in the database.",
        requestBody: `{\n  "name": "Alice Johnson",\n  "email": "alice@uni.edu",\n  "course": "Computer Science"\n}`,
        responses: [
          { code: "201", desc: "Student created successfully", body: `{\n  "id": 1,\n  "name": "Alice Johnson",\n  "email": "alice@uni.edu",\n  "course": "Computer Science"\n}` },
          { code: "400", desc: "Invalid input data", body: `{ "error": "Validation failed", "message": "Name is required" }` }
        ],
        parameters: []
      },
      {
        id: "e2", method: "GET", path: "/students", tag: "student",
        summary: "Get all students",
        description: "Returns a list of all students in the system.",
        requestBody: "",
        responses: [
          { code: "200", desc: "Successful operation", body: `[\n  { "id": 1, "name": "Alice Johnson", "email": "alice@uni.edu", "course": "Computer Science" },\n  { "id": 2, "name": "Bob Smith", "email": "bob@uni.edu", "course": "Mathematics" }\n]` }
        ],
        parameters: []
      },
      {
        id: "e3", method: "GET", path: "/students/{id}", tag: "student",
        summary: "Get student by ID",
        description: "Returns a single student by their ID.",
        requestBody: "",
        responses: [
          { code: "200", desc: "Student found", body: `{\n  "id": 1,\n  "name": "Alice Johnson",\n  "email": "alice@uni.edu",\n  "course": "Computer Science"\n}` },
          { code: "404", desc: "Student not found", body: `{ "error": "Not Found", "message": "Student with id 999 not found" }` }
        ],
        parameters: [{ name: "id", in: "path", required: true, type: "integer", example: "1", description: "ID of student to return" }]
      },
      {
        id: "e4", method: "PUT", path: "/students/{id}", tag: "student",
        summary: "Update student by ID",
        description: "Updates an existing student's details.",
        requestBody: `{\n  "name": "Alice M. Johnson",\n  "email": "alice.m@uni.edu",\n  "course": "Data Science"\n}`,
        responses: [
          { code: "200", desc: "Student updated", body: `{\n  "id": 1,\n  "name": "Alice M. Johnson",\n  "email": "alice.m@uni.edu",\n  "course": "Data Science"\n}` },
          { code: "404", desc: "Student not found", body: `{ "error": "Not Found", "message": "Student with id 999 not found" }` }
        ],
        parameters: [{ name: "id", in: "path", required: true, type: "integer", example: "1", description: "ID of student to update" }]
      },
      {
        id: "e5", method: "DELETE", path: "/students/{id}", tag: "student",
        summary: "Delete student by ID",
        description: "Permanently removes a student from the system.",
        requestBody: "",
        responses: [
          { code: "204", desc: "Student deleted successfully", body: "" },
          { code: "404", desc: "Student not found", body: `{ "error": "Not Found", "message": "Student with id 999 not found" }` }
        ],
        parameters: [{ name: "id", in: "path", required: true, type: "integer", example: "1", description: "ID of student to delete" }]
      }
    ],
    schemas: [
      {
        name: "Student",
        fields: [
          { name: "id", type: "integer($int64)", required: false, description: "Auto-generated unique ID", example: "1" },
          { name: "name", type: "string", required: true, description: "Full name of the student", example: "Alice Johnson" },
          { name: "email", type: "string(email)", required: true, description: "Student email address", example: "alice@uni.edu" },
          { name: "course", type: "string", required: false, description: "Enrolled course name", example: "Computer Science" }
        ]
      }
    ]
  },
  blank: {
    title: "My Project API",
    version: "1.0.0",
    description: "API description goes here.",
    baseUrl: "http://localhost:8080",
    tags: [{ name: "resource", description: "Operations on resource" }],
    endpoints: [],
    schemas: []
  }
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const METHOD_STYLE = {
  GET:    { bg: "#49cc90", text: "#fff", light: "#e8f8f2", border: "#49cc90" },
  POST:   { bg: "#61affe", text: "#fff", light: "#e8f4ff", border: "#61affe" },
  PUT:    { bg: "#fca130", text: "#fff", light: "#fff6e8", border: "#fca130" },
  DELETE: { bg: "#f93e3e", text: "#fff", light: "#fde8e8", border: "#f93e3e" },
  PATCH:  { bg: "#50e3c2", text: "#fff", light: "#e8fdf9", border: "#50e3c2" },
};
const CODE_STYLE = {
  "200": { color: "#49cc90" }, "201": { color: "#61affe" },
  "204": { color: "#49cc90" }, "400": { color: "#fca130" },
  "401": { color: "#f93e3e" }, "404": { color: "#f93e3e" },
  "500": { color: "#f93e3e" },
};
const codeColor = (c) => CODE_STYLE[c]?.color || "#aaa";

function generateMockResponse(endpoint, paramValues, bodyValue) {
  const successResp = endpoint.responses.find(r => r.code.startsWith("2"));
  if (!successResp) return { code: "200", body: "{}" };
  let body = successResp.body;
  // Replace path param placeholders
  endpoint.parameters.forEach(p => {
    if (paramValues[p.name]) body = body.replace(new RegExp(p.example || "1", "g"), paramValues[p.name]);
  });
  return { code: successResp.code, desc: successResp.desc, body };
}

// ─── MODAL EDITOR ─────────────────────────────────────────────────────────────
function EditModal({ data, onSave, onClose }) {
  const [local, setLocal] = useState(JSON.parse(JSON.stringify(data)));

  const updateEndpoint = (idx, field, val) => {
    const eps = [...local.endpoints];
    eps[idx] = { ...eps[idx], [field]: val };
    setLocal({ ...local, endpoints: eps });
  };
  const updateEndpointParam = (eIdx, pIdx, field, val) => {
    const eps = [...local.endpoints];
    const params = [...(eps[eIdx].parameters || [])];
    params[pIdx] = { ...params[pIdx], [field]: val };
    eps[eIdx] = { ...eps[eIdx], parameters: params };
    setLocal({ ...local, endpoints: eps });
  };
  const updateEndpointResp = (eIdx, rIdx, field, val) => {
    const eps = [...local.endpoints];
    const resps = [...(eps[eIdx].responses || [])];
    resps[rIdx] = { ...resps[rIdx], [field]: val };
    eps[eIdx] = { ...eps[eIdx], responses: resps };
    setLocal({ ...local, endpoints: eps });
  };
  const addEndpoint = () => {
    setLocal({
      ...local, endpoints: [...local.endpoints, {
        id: `e${Date.now()}`, method: "GET", path: "/resource", tag: local.tags[0]?.name || "default",
        summary: "New endpoint", description: "", requestBody: "", responses: [{ code: "200", desc: "Success", body: "{}" }], parameters: []
      }]
    });
  };
  const removeEndpoint = (idx) => setLocal({ ...local, endpoints: local.endpoints.filter((_, i) => i !== idx) });

  const updateSchema = (sIdx, field, val) => {
    const sc = [...local.schemas];
    sc[sIdx] = { ...sc[sIdx], [field]: val };
    setLocal({ ...local, schemas: sc });
  };
  const updateSchemaField = (sIdx, fIdx, field, val) => {
    const sc = [...local.schemas];
    const fields = [...sc[sIdx].fields];
    fields[fIdx] = { ...fields[fIdx], [field]: val };
    sc[sIdx] = { ...sc[sIdx], fields };
    setLocal({ ...local, schemas: sc });
  };
  const addSchema = () => setLocal({ ...local, schemas: [...local.schemas, { name: "NewModel", fields: [{ name: "id", type: "integer", required: false, description: "", example: "1" }] }] });
  const addSchemaField = (sIdx) => {
    const sc = [...local.schemas];
    sc[sIdx] = { ...sc[sIdx], fields: [...sc[sIdx].fields, { name: "field", type: "string", required: false, description: "", example: "" }] };
    setLocal({ ...local, schemas: sc });
  };

  const inp = "background:#1a1a2e;border:1px solid #334;color:#e0e8ff;padding:6px 10px;border-radius:6px;font-size:13px;width:100%;box-sizing:border-box;outline:none;font-family:'JetBrains Mono',monospace;";
  const sel = inp + "cursor:pointer;";
  const label = "display:block;color:#7ec8e3;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px;";
  const section = "background:#111827;border:1px solid #1e293b;border-radius:10px;padding:16px;margin-bottom:14px;";

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.85)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px", overflowY: "auto" }}>
      <div style={{ background: "#0d1117", border: "1px solid #30363d", borderRadius: 14, width: "min(900px,100%)", padding: 28, color: "#e0e8ff", fontFamily: "'JetBrains Mono',monospace" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#49cc90", letterSpacing: "-.02em" }}>✏️ Edit API Definition</div>
          <button onClick={onClose} style={{ background: "#21262d", border: "1px solid #30363d", color: "#aaa", borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13 }}>✕ Cancel</button>
        </div>

        {/* API Info */}
        <div style={{ background: "#161b22", border: "1px solid #1e293b", borderRadius: 10, padding: 16, marginBottom: 14 }}>
          <div style={{ color: "#49cc90", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", marginBottom: 12 }}>▸ API INFO</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[["title","API Title"],["version","Version"],["baseUrl","Base URL"],["description","Description"]].map(([k, lb]) => (
              <div key={k} style={{ gridColumn: k === "description" ? "1/-1" : "auto" }}>
                <label style={{ display: "block", color: "#7ec8e3", fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 4 }}>{lb}</label>
                {k === "description"
                  ? <textarea value={local[k]} onChange={e => setLocal({ ...local, [k]: e.target.value })} rows={2} style={{ ...inp.split(";").reduce((a, s) => { const [k, v] = s.split(":"); if (k && v) a[k.trim()] = v.trim(); return a; }, {}), resize: "vertical" }} />
                  : <input value={local[k]} onChange={e => setLocal({ ...local, [k]: e.target.value })} style={{ background: "#1a1a2e", border: "1px solid #334", color: "#e0e8ff", padding: "6px 10px", borderRadius: 6, fontSize: 13, width: "100%", boxSizing: "border-box", outline: "none", fontFamily: "'JetBrains Mono',monospace" }} />
                }
              </div>
            ))}
          </div>
        </div>

        {/* Endpoints */}
        <div style={{ color: "#49cc90", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", marginBottom: 10 }}>▸ ENDPOINTS ({local.endpoints.length})</div>
        {local.endpoints.map((ep, eIdx) => (
          <div key={ep.id} style={{ background: "#161b22", border: `1px solid ${METHOD_STYLE[ep.method]?.bg || "#334"}44`, borderRadius: 10, padding: 14, marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
              <select value={ep.method} onChange={e => updateEndpoint(eIdx, "method", e.target.value)}
                style={{ background: METHOD_STYLE[ep.method]?.bg, color: "#fff", border: "none", borderRadius: 6, padding: "5px 10px", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "monospace" }}>
                {["GET","POST","PUT","DELETE","PATCH"].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <input value={ep.path} onChange={e => updateEndpoint(eIdx, "path", e.target.value)} placeholder="/path/{id}" style={{ background: "#1a1a2e", border: "1px solid #334", color: "#7ec8e3", padding: "5px 10px", borderRadius: 6, fontSize: 13, flex: 1, minWidth: 160, outline: "none", fontFamily: "monospace" }} />
              <input value={ep.summary} onChange={e => updateEndpoint(eIdx, "summary", e.target.value)} placeholder="Summary" style={{ background: "#1a1a2e", border: "1px solid #334", color: "#e0e8ff", padding: "5px 10px", borderRadius: 6, fontSize: 13, flex: 2, minWidth: 160, outline: "none", fontFamily: "monospace" }} />
              <button onClick={() => removeEndpoint(eIdx)} style={{ background: "#3d1515", border: "1px solid #f93e3e44", color: "#f93e3e", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, flexShrink: 0 }}>✕</button>
            </div>
            <textarea value={ep.description} onChange={e => updateEndpoint(eIdx, "description", e.target.value)} placeholder="Longer description..." rows={1}
              style={{ background: "#1a1a2e", border: "1px solid #334", color: "#aaa", padding: "6px 10px", borderRadius: 6, fontSize: 12, width: "100%", boxSizing: "border-box", resize: "vertical", outline: "none", marginBottom: 10, fontFamily: "monospace" }} />

            {/* Parameters */}
            {ep.parameters.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 6 }}>PARAMETERS</div>
                {ep.parameters.map((p, pIdx) => (
                  <div key={pIdx} style={{ display: "flex", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                    {[["name","Name"],["type","Type"],["example","Example"],["description","Description"]].map(([f, pl]) => (
                      <input key={f} value={p[f] || ""} onChange={e => updateEndpointParam(eIdx, pIdx, f, e.target.value)} placeholder={pl}
                        style={{ background: "#1a1a2e", border: "1px solid #334", color: "#e0e8ff", padding: "4px 8px", borderRadius: 5, fontSize: 12, flex: 1, minWidth: 80, outline: "none", fontFamily: "monospace" }} />
                    ))}
                    <label style={{ display: "flex", alignItems: "center", gap: 4, color: "#fca130", fontSize: 12, cursor: "pointer" }}>
                      <input type="checkbox" checked={p.required} onChange={e => updateEndpointParam(eIdx, pIdx, "required", e.target.checked)} />req
                    </label>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => {
              const eps = [...local.endpoints];
              eps[eIdx] = { ...eps[eIdx], parameters: [...(eps[eIdx].parameters || []), { name: "param", in: "path", required: true, type: "integer", example: "1", description: "" }] };
              setLocal({ ...local, endpoints: eps });
            }} style={{ background: "transparent", border: "1px solid #334", color: "#7ec8e3", borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 11, marginBottom: 8 }}>+ Add Parameter</button>

            {/* Request Body */}
            {["POST","PUT","PATCH"].includes(ep.method) && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>REQUEST BODY (JSON)</div>
                <textarea value={ep.requestBody} onChange={e => updateEndpoint(eIdx, "requestBody", e.target.value)} rows={3}
                  style={{ background: "#1a1a2e", border: "1px solid #334", color: "#98c379", padding: "6px 10px", borderRadius: 6, fontSize: 12, width: "100%", boxSizing: "border-box", resize: "vertical", outline: "none", fontFamily: "monospace" }} />
              </div>
            )}

            {/* Responses */}
            <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 6 }}>RESPONSES</div>
            {ep.responses.map((r, rIdx) => (
              <div key={rIdx} style={{ display: "flex", gap: 8, marginBottom: 6, alignItems: "flex-start", flexWrap: "wrap" }}>
                <input value={r.code} onChange={e => updateEndpointResp(eIdx, rIdx, "code", e.target.value)} placeholder="200"
                  style={{ background: "#1a1a2e", border: `1px solid ${codeColor(r.code)}55`, color: codeColor(r.code), padding: "4px 8px", borderRadius: 5, fontSize: 13, width: 60, fontWeight: 700, outline: "none", fontFamily: "monospace", flexShrink: 0 }} />
                <input value={r.desc} onChange={e => updateEndpointResp(eIdx, rIdx, "desc", e.target.value)} placeholder="Description"
                  style={{ background: "#1a1a2e", border: "1px solid #334", color: "#e0e8ff", padding: "4px 8px", borderRadius: 5, fontSize: 12, flex: 1, minWidth: 120, outline: "none", fontFamily: "monospace" }} />
                <textarea value={r.body} onChange={e => updateEndpointResp(eIdx, rIdx, "body", e.target.value)} placeholder='{"key":"value"}' rows={1}
                  style={{ background: "#1a1a2e", border: "1px solid #334", color: "#98c379", padding: "4px 8px", borderRadius: 5, fontSize: 11, flex: 2, minWidth: 160, resize: "vertical", outline: "none", fontFamily: "monospace" }} />
                <button onClick={() => {
                  const eps = [...local.endpoints];
                  eps[eIdx] = { ...eps[eIdx], responses: eps[eIdx].responses.filter((_, i) => i !== rIdx) };
                  setLocal({ ...local, endpoints: eps });
                }} style={{ background: "transparent", border: "none", color: "#f93e3e", cursor: "pointer", fontSize: 14, padding: "2px 6px" }}>✕</button>
              </div>
            ))}
            <button onClick={() => {
              const eps = [...local.endpoints];
              eps[eIdx] = { ...eps[eIdx], responses: [...eps[eIdx].responses, { code: "400", desc: "Bad Request", body: '{"error":"message"}' }] };
              setLocal({ ...local, endpoints: eps });
            }} style={{ background: "transparent", border: "1px solid #334", color: "#7ec8e3", borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 11 }}>+ Add Response</button>
          </div>
        ))}
        <button onClick={addEndpoint} style={{ background: "#0d2d1a", border: "1px dashed #49cc90", color: "#49cc90", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 700, width: "100%", marginBottom: 18 }}>+ Add Endpoint</button>

        {/* Schemas */}
        <div style={{ color: "#49cc90", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", marginBottom: 10 }}>▸ SCHEMAS</div>
        {local.schemas.map((sc, sIdx) => (
          <div key={sIdx} style={{ background: "#161b22", border: "1px solid #1e293b", borderRadius: 10, padding: 14, marginBottom: 10 }}>
            <input value={sc.name} onChange={e => updateSchema(sIdx, "name", e.target.value)} placeholder="ModelName"
              style={{ background: "#1a1a2e", border: "1px solid #334", color: "#fca130", padding: "5px 10px", borderRadius: 6, fontSize: 14, fontWeight: 700, width: "100%", boxSizing: "border-box", outline: "none", marginBottom: 10, fontFamily: "monospace" }} />
            {sc.fields.map((f, fIdx) => (
              <div key={fIdx} style={{ display: "flex", gap: 8, marginBottom: 6, flexWrap: "wrap", alignItems: "center" }}>
                {[["name","Field Name"],["type","Type"],["example","Example"],["description","Description"]].map(([k, pl]) => (
                  <input key={k} value={f[k] || ""} onChange={e => updateSchemaField(sIdx, fIdx, k, e.target.value)} placeholder={pl}
                    style={{ background: "#1a1a2e", border: "1px solid #334", color: k === "name" ? "#e06c75" : "#e0e8ff", padding: "4px 8px", borderRadius: 5, fontSize: 12, flex: 1, minWidth: 80, outline: "none", fontFamily: "monospace" }} />
                ))}
                <label style={{ display: "flex", alignItems: "center", gap: 4, color: "#fca130", fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>
                  <input type="checkbox" checked={f.required} onChange={e => updateSchemaField(sIdx, fIdx, "required", e.target.checked)} />req
                </label>
              </div>
            ))}
            <button onClick={() => addSchemaField(sIdx)} style={{ background: "transparent", border: "1px solid #334", color: "#7ec8e3", borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontSize: 11 }}>+ Add Field</button>
          </div>
        ))}
        <button onClick={addSchema} style={{ background: "#1a1506", border: "1px dashed #fca130", color: "#fca130", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 700, width: "100%", marginBottom: 24 }}>+ Add Schema</button>

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ background: "#21262d", border: "1px solid #30363d", color: "#aaa", borderRadius: 8, padding: "9px 22px", cursor: "pointer", fontSize: 14 }}>Cancel</button>
          <button onClick={() => onSave(local)} style={{ background: "#49cc90", border: "none", color: "#fff", borderRadius: 8, padding: "9px 22px", cursor: "pointer", fontSize: 14, fontWeight: 800 }}>✓ Save & Preview</button>
        </div>
      </div>
    </div>
  );
}

// ─── TRY-IT-OUT PANEL ────────────────────────────────────────────────────────
function TryItOut({ endpoint, onClose }) {
  const [paramVals, setParamVals] = useState({});
  const [bodyVal, setBodyVal] = useState(endpoint.requestBody || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const execute = () => {
    setLoading(true);
    setTimeout(() => {
      const resp = generateMockResponse(endpoint, paramVals, bodyVal);
      setResult(resp);
      setLoading(false);
    }, 600);
  };

  const ms = METHOD_STYLE[endpoint.method] || METHOD_STYLE.GET;

  // Build display URL
  let displayUrl = `http://localhost:8080${endpoint.path}`;
  Object.entries(paramVals).forEach(([k, v]) => { displayUrl = displayUrl.replace(`{${k}}`, v || `{${k}}`); });

  return (
    <div style={{ background: "#0d1117", border: `1px solid ${ms.bg}44`, borderRadius: 10, padding: 18, marginTop: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ color: ms.bg, fontWeight: 800, fontSize: 13, fontFamily: "monospace" }}>⚡ TRY IT OUT</span>
        <button onClick={onClose} style={{ background: "transparent", border: "1px solid #334", color: "#aaa", borderRadius: 6, padding: "3px 10px", cursor: "pointer", fontSize: 12 }}>✕ Close</button>
      </div>

      {/* Path Parameters */}
      {endpoint.parameters.filter(p => p.in === "path" || !p.in).map(p => (
        <div key={p.name} style={{ marginBottom: 10 }}>
          <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
            {p.name} <span style={{ color: "#fca130" }}>{p.required ? "* required" : "optional"}</span>
            <span style={{ color: "#666", marginLeft: 8 }}>{p.type}</span>
          </div>
          <div style={{ color: "#666", fontSize: 11, marginBottom: 4 }}>{p.description}</div>
          <input
            value={paramVals[p.name] || ""}
            onChange={e => setParamVals({ ...paramVals, [p.name]: e.target.value })}
            placeholder={`Example: ${p.example || "1"}`}
            style={{ background: "#1a1a2e", border: "1px solid #49cc90", color: "#e0e8ff", padding: "7px 12px", borderRadius: 7, fontSize: 13, width: "100%", boxSizing: "border-box", outline: "none", fontFamily: "monospace" }}
          />
        </div>
      ))}

      {/* Request Body */}
      {["POST","PUT","PATCH"].includes(endpoint.method) && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>REQUEST BODY <span style={{ color: "#aaa" }}>(application/json)</span></div>
          <textarea value={bodyVal} onChange={e => setBodyVal(e.target.value)} rows={5}
            style={{ background: "#1a1a2e", border: "1px solid #49cc90", color: "#98c379", padding: "8px 12px", borderRadius: 7, fontSize: 13, width: "100%", boxSizing: "border-box", resize: "vertical", outline: "none", fontFamily: "monospace" }} />
        </div>
      )}

      <button onClick={execute} disabled={loading}
        style={{ background: ms.bg, border: "none", color: "#fff", borderRadius: 8, padding: "9px 24px", cursor: "pointer", fontSize: 14, fontWeight: 800, opacity: loading ? .6 : 1, transition: "opacity .2s" }}>
        {loading ? "⏳ Sending..." : "▶  Execute"}
      </button>

      {/* Result */}
      {result && (
        <div style={{ marginTop: 16, animation: "fadeIn .3s ease" }}>
          <div style={{ color: "#7ec8e3", fontSize: 11, fontWeight: 700, marginBottom: 8 }}>RESPONSES</div>
          <div style={{ background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ padding: "8px 14px", background: "#111827", display: "flex", gap: 16, alignItems: "center", borderBottom: "1px solid #1e293b" }}>
              <div style={{ color: "#888", fontSize: 11 }}>Request URL</div>
              <div style={{ color: "#61affe", fontFamily: "monospace", fontSize: 12 }}>{displayUrl}</div>
            </div>
            <div style={{ padding: "8px 14px", background: "#111827", display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid #1e293b" }}>
              <div style={{ color: "#888", fontSize: 11 }}>Code</div>
              <div style={{ color: codeColor(result.code), fontFamily: "monospace", fontSize: 18, fontWeight: 800 }}>{result.code}</div>
              <div style={{ color: "#aaa", fontSize: 12 }}>{result.desc}</div>
            </div>
            {result.body && (
              <div style={{ padding: 14 }}>
                <div style={{ color: "#888", fontSize: 11, marginBottom: 6 }}>Response body</div>
                <pre style={{ color: "#98c379", fontFamily: "monospace", fontSize: 13, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{result.body}</pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ENDPOINT ROW ─────────────────────────────────────────────────────────────
function EndpointCard({ ep }) {
  const [open, setOpen] = useState(false);
  const [tryOpen, setTryOpen] = useState(false);
  const ms = METHOD_STYLE[ep.method] || METHOD_STYLE.GET;

  return (
    <div style={{ marginBottom: 8, borderRadius: 10, overflow: "hidden", border: open ? `1px solid ${ms.bg}66` : "1px solid #1e293b", transition: "border .2s" }}>
      {/* Header row */}
      <div onClick={() => setOpen(!open)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", background: open ? `${ms.bg}12` : "#161b22", cursor: "pointer", transition: "background .2s", userSelect: "none" }}>
        <span style={{ background: ms.bg, color: ms.text, fontFamily: "monospace", fontWeight: 800, fontSize: 13, borderRadius: 5, padding: "3px 10px", minWidth: 70, textAlign: "center", flexShrink: 0, letterSpacing: ".04em" }}>{ep.method}</span>
        <span style={{ color: "#7ec8e3", fontFamily: "monospace", fontSize: 14, flex: 1, wordBreak: "break-all" }}>{ep.path}</span>
        <span style={{ color: "#888", fontSize: 13, flex: 2, display: "none" }}>{ep.summary}</span>
        <span style={{ color: "#ccc", fontSize: 13, flex: 2 }}>{ep.summary}</span>
        <span style={{ color: "#666", fontSize: 14, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
      </div>

      {/* Expanded detail */}
      {open && (
        <div style={{ background: "#0f1520", padding: "16px 20px", borderTop: `1px solid ${ms.bg}33` }}>
          {ep.description && <p style={{ color: "#aaa", fontSize: 13, margin: "0 0 14px", lineHeight: 1.6 }}>{ep.description}</p>}

          {/* Parameters */}
          {ep.parameters?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: "#e0e8ff", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Parameters</div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#1a1a2e" }}>
                    {["Name","Description","Required","Type","Example"].map(h => (
                      <th key={h} style={{ padding: "6px 12px", textAlign: "left", color: "#7ec8e3", fontWeight: 700, fontSize: 11, letterSpacing: ".06em", borderBottom: "1px solid #223" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ep.parameters.map((p, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? "#111827" : "transparent" }}>
                      <td style={{ padding: "6px 12px", fontFamily: "monospace", color: "#e06c75", fontWeight: 700 }}>{p.name}</td>
                      <td style={{ padding: "6px 12px", color: "#aaa" }}>{p.description}</td>
                      <td style={{ padding: "6px 12px", color: p.required ? "#fca130" : "#555" }}>{p.required ? "✓ required" : "optional"}</td>
                      <td style={{ padding: "6px 12px", fontFamily: "monospace", color: "#61affe" }}>{p.type}</td>
                      <td style={{ padding: "6px 12px", fontFamily: "monospace", color: "#98c379" }}>{p.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Request Body */}
          {ep.requestBody && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: "#e0e8ff", fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Request body <span style={{ color: "#666", fontWeight: 400, fontSize: 12 }}>application/json</span></div>
              <pre style={{ background: "#1a1a2e", border: "1px solid #223", borderRadius: 8, padding: "12px 16px", color: "#98c379", fontSize: 13, margin: 0, overflowX: "auto", fontFamily: "monospace" }}>{ep.requestBody}</pre>
            </div>
          )}

          {/* Responses */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ color: "#e0e8ff", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Responses</div>
            {ep.responses.map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 16, padding: "8px 12px", background: i % 2 === 0 ? "#111827" : "transparent", borderRadius: 6, marginBottom: 4, alignItems: "flex-start" }}>
                <span style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 16, color: codeColor(r.code), flexShrink: 0, minWidth: 44 }}>{r.code}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#ccc", fontSize: 13, marginBottom: r.body ? 6 : 0 }}>{r.desc}</div>
                  {r.body && <pre style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 6, padding: "8px 12px", color: "#98c379", fontSize: 12, margin: 0, overflowX: "auto", fontFamily: "monospace" }}>{r.body}</pre>}
                </div>
              </div>
            ))}
          </div>

          {/* Try it out toggle */}
          <button onClick={() => setTryOpen(!tryOpen)}
            style={{ background: tryOpen ? "#1a1a2e" : ms.bg, border: `2px solid ${ms.bg}`, color: tryOpen ? ms.bg : "#fff", borderRadius: 8, padding: "7px 20px", cursor: "pointer", fontSize: 13, fontWeight: 800, transition: "all .2s" }}>
            {tryOpen ? "✕ Close Try-it-out" : "⚡ Try it out"}
          </button>

          {tryOpen && <TryItOut endpoint={ep} onClose={() => setTryOpen(false)} />}
        </div>
      )}
    </div>
  );
}

// ─── SCHEMA CARD ─────────────────────────────────────────────────────────────
function SchemaCard({ schema }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom: 8, borderRadius: 10, overflow: "hidden", border: open ? "1px solid #fca13066" : "1px solid #1e293b" }}>
      <div onClick={() => setOpen(!open)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", background: open ? "#fca13010" : "#161b22", cursor: "pointer" }}>
        <span style={{ color: "#fca130", fontFamily: "monospace", fontWeight: 800, fontSize: 14 }}>{schema.name}</span>
        <span style={{ color: "#666", fontSize: 12 }}>{`{ ${schema.fields.map(f => f.name).join(", ")} }`}</span>
        <span style={{ color: "#666", fontSize: 14, marginLeft: "auto" }}>{open ? "▲" : "▼"}</span>
      </div>
      {open && (
        <div style={{ background: "#0f1520", padding: "16px 20px", borderTop: "1px solid #fca13033" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: "#1a1a2e" }}>
                {["Field","Type","Required","Example","Description"].map(h => (
                  <th key={h} style={{ padding: "6px 12px", textAlign: "left", color: "#7ec8e3", fontWeight: 700, fontSize: 11, letterSpacing: ".06em", borderBottom: "1px solid #223" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schema.fields.map((f, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? "#111827" : "transparent" }}>
                  <td style={{ padding: "7px 12px", fontFamily: "monospace", color: "#e06c75", fontWeight: 700 }}>{f.name}</td>
                  <td style={{ padding: "7px 12px", fontFamily: "monospace", color: "#61affe" }}>{f.type}</td>
                  <td style={{ padding: "7px 12px", color: f.required ? "#fca130" : "#555" }}>{f.required ? "✓ required" : "—"}</td>
                  <td style={{ padding: "7px 12px", fontFamily: "monospace", color: "#98c379" }}>{f.example || "—"}</td>
                  <td style={{ padding: "7px 12px", color: "#aaa" }}>{f.description || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function SwaggerSimulator() {
  const [data, setData] = useState(PRESETS.student);
  const [editing, setEditing] = useState(false);
  const [activeTag, setActiveTag] = useState("all");
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const tags = ["all", ...data.tags.map(t => t.name)];
  const visibleEndpoints = activeTag === "all" ? data.endpoints : data.endpoints.filter(e => e.tag === activeTag);

  const methodCounts = {};
  data.endpoints.forEach(e => { methodCounts[e.method] = (methodCounts[e.method] || 0) + 1; });

  return (
    <div style={{ minHeight: "100vh", background: "#0a0e1a", fontFamily: "'JetBrains Mono', 'Fira Code', monospace", color: "#e0e8ff" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #0a0e1a; }
        ::-webkit-scrollbar-thumb { background: #334; border-radius: 3px; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
        @keyframes slideDown { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:none; } }
        .ep-hover:hover { opacity:.85; }
      `}</style>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 20, right: 20, background: "#49cc90", color: "#fff", borderRadius: 10, padding: "10px 20px", fontWeight: 700, fontSize: 13, zIndex: 2000, animation: "slideDown .3s ease" }}>
          ✓ {toast}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <EditModal
          data={data}
          onSave={(d) => { setData(d); setEditing(false); showToast("API definition saved!"); }}
          onClose={() => setEditing(false)}
        />
      )}

      {/* Top bar */}
      <div style={{ background: "#161b22", borderBottom: "1px solid #1e293b", padding: "12px 24px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#49cc90,#61affe)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚡</div>
          <div>
            <div style={{ color: "#49cc90", fontWeight: 800, fontSize: 14, letterSpacing: "-.02em" }}>Swagger UI Simulator</div>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: ".08em" }}>STUDENT PROJECT PREVIEW</div>
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => { setData(PRESETS.student); showToast("Loaded Student CRUD preset"); }}
          style={{ background: "#1a2e1a", border: "1px solid #49cc9044", color: "#49cc90", borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
          📦 Load Student Preset
        </button>
        <button onClick={() => { setData(PRESETS.blank); showToast("Cleared — start fresh!"); }}
          style={{ background: "#1a1a2e", border: "1px solid #334", color: "#aaa", borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 12 }}>
          🗒 New / Reset
        </button>
        <button onClick={() => setEditing(true)}
          style={{ background: "#49cc90", border: "none", color: "#fff", borderRadius: 8, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 800 }}>
          ✏️ Edit API
        </button>
      </div>

      {/* Main */}
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 16px" }}>

        {/* API Header Card */}
        <div style={{ background: "linear-gradient(135deg,#0d2d1a,#0d1a2d)", border: "1px solid #1e3a2e", borderRadius: 14, padding: 24, marginBottom: 20, animation: "fadeIn .4s ease" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8, flexWrap: "wrap" }}>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: "-.02em" }}>{data.title}</h1>
                <span style={{ background: "#49cc9022", border: "1px solid #49cc9044", color: "#49cc90", borderRadius: 20, padding: "2px 12px", fontSize: 12, fontWeight: 700 }}>{data.version}</span>
                <span style={{ background: "#1e293b", color: "#61affe", borderRadius: 6, padding: "2px 10px", fontSize: 11, fontFamily: "monospace" }}>OAS 3.0</span>
              </div>
              <p style={{ margin: "0 0 12px", color: "#7ec8e3", fontSize: 13, lineHeight: 1.6 }}>{data.description}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ color: "#555", fontSize: 12 }}>Servers:</span>
                <span style={{ background: "#1a1a2e", border: "1px solid #334", color: "#98c379", borderRadius: 6, padding: "3px 12px", fontSize: 12, fontFamily: "monospace" }}>{data.baseUrl}</span>
              </div>
            </div>
            {/* Stat pills */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {Object.entries(methodCounts).map(([m, c]) => (
                <div key={m} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ background: METHOD_STYLE[m]?.bg, color: "#fff", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 800, minWidth: 60, textAlign: "center", fontFamily: "monospace" }}>{m}</span>
                  <span style={{ color: "#666", fontSize: 12 }}>{c} endpoint{c > 1 ? "s" : ""}</span>
                </div>
              ))}
              {data.schemas.length > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ background: "#fca13022", border: "1px solid #fca13044", color: "#fca130", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 800, minWidth: 60, textAlign: "center" }}>MODEL</span>
                  <span style={{ color: "#666", fontSize: 12 }}>{data.schemas.length} schema{data.schemas.length > 1 ? "s" : ""}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tag filter tabs */}
        {data.tags.length > 0 && (
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {tags.map(tag => (
              <button key={tag} onClick={() => setActiveTag(tag)}
                style={{ background: activeTag === tag ? "#49cc90" : "#161b22", border: `1px solid ${activeTag === tag ? "#49cc90" : "#1e293b"}`, color: activeTag === tag ? "#fff" : "#888", borderRadius: 20, padding: "5px 16px", cursor: "pointer", fontSize: 12, fontWeight: activeTag === tag ? 700 : 400, transition: "all .2s" }}>
                {tag === "all" ? `All (${data.endpoints.length})` : tag}
              </button>
            ))}
          </div>
        )}

        {/* Endpoints */}
        {data.tags
          .filter(tag => activeTag === "all" || tag.name === activeTag)
          .map(tag => {
            const tagEps = visibleEndpoints.filter(e => e.tag === tag.name);
            if (tagEps.length === 0 && activeTag !== "all") return null;
            return (
              <div key={tag.name} style={{ marginBottom: 24, animation: "fadeIn .3s ease" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, padding: "10px 16px", background: "#111827", borderRadius: 10, border: "1px solid #1e293b" }}>
                  <div style={{ width: 8, height: 8, background: "#49cc90", borderRadius: "50%" }} />
                  <span style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>{tag.name}</span>
                  <span style={{ color: "#555", fontSize: 13 }}>{tag.description}</span>
                  <span style={{ marginLeft: "auto", color: "#334", fontSize: 12 }}>{tagEps.length} endpoint{tagEps.length !== 1 ? "s" : ""}</span>
                </div>
                {tagEps.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 24, color: "#334", fontSize: 13, border: "1px dashed #1e293b", borderRadius: 10 }}>
                    No endpoints for this tag yet. Click <strong style={{ color: "#49cc90" }}>✏️ Edit API</strong> to add some.
                  </div>
                ) : (
                  tagEps.map(ep => <EndpointCard key={ep.id} ep={ep} />)
                )}
              </div>
            );
          })}

        {/* Endpoints with no matching tag */}
        {activeTag === "all" && visibleEndpoints.filter(e => !data.tags.find(t => t.name === e.tag)).length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ color: "#555", fontSize: 12, marginBottom: 8 }}>Other</div>
            {visibleEndpoints.filter(e => !data.tags.find(t => t.name === e.tag)).map(ep => <EndpointCard key={ep.id} ep={ep} />)}
          </div>
        )}

        {data.endpoints.length === 0 && (
          <div style={{ textAlign: "center", padding: "60px 24px", color: "#334", animation: "fadeIn .4s ease" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
            <div style={{ fontSize: 16, color: "#555", marginBottom: 8 }}>No endpoints defined yet.</div>
            <div style={{ fontSize: 13, color: "#334", marginBottom: 20 }}>Click <strong style={{ color: "#49cc90" }}>Edit API</strong> to add your endpoints, or load the Student preset.</div>
            <button onClick={() => { setData(PRESETS.student); showToast("Loaded Student CRUD preset!"); }}
              style={{ background: "#49cc90", border: "none", color: "#fff", borderRadius: 10, padding: "10px 24px", cursor: "pointer", fontSize: 14, fontWeight: 800 }}>
              📦 Load Student Preset
            </button>
          </div>
        )}

        {/* Schemas */}
        {data.schemas.length > 0 && (
          <div style={{ marginTop: 32, animation: "fadeIn .4s ease" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, padding: "10px 16px", background: "#111827", borderRadius: 10, border: "1px solid #1e293b" }}>
              <div style={{ width: 8, height: 8, background: "#fca130", borderRadius: "50%" }} />
              <span style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>Schemas</span>
              <span style={{ color: "#555", fontSize: 13 }}>Data Models</span>
            </div>
            {data.schemas.map((sc, i) => <SchemaCard key={i} schema={sc} />)}
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 40, textAlign: "center", padding: "20px", borderTop: "1px solid #1e293b", color: "#333", fontSize: 11 }}>
          Swagger UI Simulator • Student Project Review Tool • Click <span style={{ color: "#49cc90" }}>✏️ Edit API</span> to customize your project's API docs
        </div>
      </div>
    </div>
  );
}
