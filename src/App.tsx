import { ConnectKitButton } from "connectkit";

import { Form } from "./components/Form";

const App = () => {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2">
        <div className="flex flex-1 items-center gap-2 px-3"></div>
        <div className="ml-auto px-3">
          <ConnectKitButton />
        </div>
      </header>

      <div className="flex flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="flex w-full max-w-xl flex-col gap-6">
          <Form />
        </div>
      </div>
    </>
  );
};

export default App;
