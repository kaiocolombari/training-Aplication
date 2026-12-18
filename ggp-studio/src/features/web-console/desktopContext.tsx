import { createContext, useContext } from "react";

export interface DesktopConsoleContextValue {
  selectedStudentId: string | null;
  onStudentSelected: (studentId: string) => void;
  onExit: () => void;
}

const DesktopConsoleContext = createContext<DesktopConsoleContextValue>({
  selectedStudentId: null,
  onStudentSelected: () => undefined,
  onExit: () => undefined,
});

export const DesktopConsoleProvider = DesktopConsoleContext.Provider;

export function useDesktopConsole() {
  return useContext(DesktopConsoleContext);
}
