import Atlas from './atlas/Atlas';
import Chrome from './atlas/Chrome';
import ProjectView from './projects/ProjectView';
import Palette from './atlas/Palette';
import type { PlateDef } from './atlas/route';

import Home from './plates/Home';
import About from './plates/About';
import Experience from './plates/Experience';
import Projects from './plates/Projects';
import Skills from './plates/Skills';
import GitHub from './plates/GitHub';
import Certificates from './plates/Certificates';
import Artwork from './plates/Artwork';
import Contact from './plates/Contact';

const PLATE_VIEWS: Record<string, () => React.ReactNode> = {
  home: Home,
  about: About,
  experience: Experience,
  projects: Projects,
  skills: Skills,
  github: GitHub,
  certificates: Certificates,
  artwork: Artwork,
  contact: Contact,
};

const renderPlate = (p: PlateDef) => {
  const View = PLATE_VIEWS[p.id];
  return <View />;
};

export default function App() {
  return (
    <Atlas
      render={renderPlate}
      overlay={
        <>
          <ProjectView />
          <Palette />
        </>
      }
      chrome={(s) => <Chrome {...s} />}
    />
  );
}
