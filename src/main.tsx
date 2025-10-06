import React from "react";
import ReactDOM from "react-dom/client";
import { BigNumber } from "bignumber.js";

import App from "./App.tsx";
import { Web3Provider } from "./Web3Provider.tsx";

import "./index.css";

const FORMAT = {
  groupSeparator: " ",
  groupSize: 3,
  decimalSeparator: ".",
};
BigNumber.config({ FORMAT, DECIMAL_PLACES: 100 });

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Web3Provider>
      <App />
    </Web3Provider>
  </React.StrictMode>
);
