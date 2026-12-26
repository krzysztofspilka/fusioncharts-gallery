import { renderComponent } from "@ember/renderer";
import App from "./app.gts";
import "./tokens.css";

renderComponent(App, { into: document.getElementById("root")! });
