import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/app/layout/AppLayout";
import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { ToastProvider } from "@/app/providers/ToastProvider";
import { HomePage } from "@/pages/home/HomePage";
import { EncoderDecoderPage } from "@/pages/encoder-decoder/EncoderDecoderPage";
import { JsonViewerPage } from "@/pages/json-viewer/JsonViewerPage";
import { HashPage } from "@/pages/hash/HashPage";
import { CognitoHostedUiPage } from "@/pages/cognito-hosted-ui/CognitoHostedUiPage";
import { NotFoundPage } from "@/pages/not-found/NotFoundPage";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="encoder-decoder" element={<EncoderDecoderPage />} />
            <Route path="json-viewer" element={<JsonViewerPage />} />
            <Route path="hash" element={<HashPage />} />
            <Route path="cognito-hosted-ui" element={<CognitoHostedUiPage />} />
            {/* Legacy per-repo paths keep working. */}
            <Route path="react-encoder-decoder-editor" element={<Navigate to="/encoder-decoder" replace />} />
            <Route path="react-json-viewer-editor" element={<Navigate to="/json-viewer" replace />} />
            <Route path="react-cognito-hosted-ui-editor" element={<Navigate to="/cognito-hosted-ui" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </ThemeProvider>
  );
}
