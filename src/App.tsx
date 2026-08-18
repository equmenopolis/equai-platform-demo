import EquAIPlatform from "@/components/EquAIPlatform";
import Header from "@/components/Header";
import { Toaster } from "@/components/ui/sonner";

const App = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
      <EquAIPlatform />
    </main>
    <Toaster richColors position="bottom-right" />
  </div>
);

export default App;
