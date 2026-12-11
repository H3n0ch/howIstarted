import { LogoLoader } from "./components/LogoLoader";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <LogoLoader />
    </div>
  );
}
