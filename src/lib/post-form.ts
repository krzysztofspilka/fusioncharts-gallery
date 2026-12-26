/** Opens a new tab by posting hidden form fields, which is how CodePen and StackBlitz take a project without an SDK. */
export function postInNewTab(action: string, fields: Record<string, string>): void {
  const form = document.createElement("form");
  form.action = action;
  form.method = "POST";
  form.target = "_blank";
  form.rel = "noopener";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
  form.remove();
}
