import Garage from './pages/Garage';
import VehicleDetail from './pages/VehicleDetail';
import Diagnostics from './pages/Diagnostics';
import Parts from './pages/Parts';
import Maintenance from './pages/Maintenance';
import Assistant from './pages/Assistant';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Garage": Garage,
    "VehicleDetail": VehicleDetail,
    "Diagnostics": Diagnostics,
    "Parts": Parts,
    "Maintenance": Maintenance,
    "Assistant": Assistant,
}

export const pagesConfig = {
    mainPage: "Garage",
    Pages: PAGES,
    Layout: __Layout,
};