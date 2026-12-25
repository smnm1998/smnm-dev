import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 응답의 X-Powered-By 헤더를 끔 (쓰는 기술을 굳이 알리지 않음)
  poweredByHeader: false,
  // next dev가 AGENTS.md를 자동으로 만들지 않게 함 (규칙은 CLAUDE.md에서 관리)
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
