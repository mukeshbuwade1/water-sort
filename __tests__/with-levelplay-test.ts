import withLevelPlay from '../plugins/with-levelplay';

const { addAdapters, MEDIATION_ADAPTERS } = withLevelPlay as unknown as {
  addAdapters: (buildGradle: string) => string;
  MEDIATION_ADAPTERS: string[];
};

const BUILD_GRADLE = `android {
    compileSdk 36
}

dependencies {
    implementation("com.facebook.react:react-android")
}
`;

describe('with-levelplay', () => {
  it('adds every mediation adapter to the dependencies block', () => {
    const result = addAdapters(BUILD_GRADLE);
    for (const coordinates of MEDIATION_ADAPTERS) {
      expect(result).toContain(`implementation "${coordinates}"`);
    }
    expect(result).toContain('implementation("com.facebook.react:react-android")');
  });

  it('lists the Unity Ads adapter, with a pinned version', () => {
    expect(MEDIATION_ADAPTERS).toContainEqual(
      expect.stringMatching(/^com\.unity3d\.ads-mediation:unityads-adapter:\d+\.\d+\.\d+$/),
    );
  });

  it('adds them once, however many times it runs', () => {
    const once = addAdapters(BUILD_GRADLE);
    expect(addAdapters(once)).toBe(once);
  });
});
