import React from "react";
import { Composition } from "remotion";
import { IvanChisovShort, IVAN_CHISOV_FRAMES } from "./videos/ivan-chisov/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="IvanChisovShort" component={IvanChisovShort} durationInFrames={IVAN_CHISOV_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
