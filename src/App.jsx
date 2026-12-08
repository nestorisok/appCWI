import { useState, useEffect, useRef } from 'react'

import L, { featureGroup, latLng, polygon } from "leaflet"
import 'leaflet-draw'
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'

import fsLogo from './assets/fs-logo-color-stacked.jpg'
import fresnoAg from './assets/fresnoAg.jpg'

const PageLogo = () => {
  return (
  <>
    <div>
      <img src={fsLogo} className="headerLogo"/>
    </div>
  </>
  )
}

const HeaderNavBar = () => {

  return (
    <>
    {/*       Navbar section        */}
    <div className="navBar">
            <a href="#">Home</a>{/*Home*/}
            <a href="#problem">Problem</a>{/*About the Problem*/}
            <a href="#solution">Solution</a>{/*About the Solution*/}
            <a href="#roi">ROI</a>{/*Find your ROI*/}
            <a href="#calcResults">Results</a>{/*Results*/}
            <a href="#who">Who are we?</a>{/*About CWI*/}
    </div>
    {/*       Navbar ended        */}

    </>
  )


}

const getFieldInfo = (layer) => {
  const latlngs = layer.getLatLngs()[0];
  const areaM2 = L.GeometryUtil.geodesicArea(latlngs);
  let perimeterM = 0;
  for (let i = 0; i < latlngs.length; i++){
    perimeterM += latlngs[i].distanceTo(latlngs[(i + 1) % latlngs.length]);
  }
  const c = layer.getBounds().getCenter();
  return { acres: areaM2 / 4046.856, perimeterFt: perimeterM * 3.28084, center: [c.lat, c.lng] };
}

const SoilData = ({mapPolygon, soilData, setSoilData}) => {
  //const [soilData, setSoilData] = useState(null);

  console.log("SoilData mapPolygon: ", mapPolygon)

  const fetchSoilData = async () => {
    if (!mapPolygon || mapPolygon.length < 3 || 
        (mapPolygon.length === 1 && mapPolygon[0][0] === 0)) {
      console.log("Coordinates not yet set");
      return;
    }

      const coordsParam = encodeURIComponent(JSON.stringify(mapPolygon));
      const response = await fetch(`http://localhost:5000/soil?coordinates=${coordsParam}`, {
        method: "GET",
      });

      const responseText = await response.text();
      let data = JSON.parse(responseText);
      setSoilData(data);
      console.log("Soil data received:", data);
      

  };
  
    return (
    <div className="soilDataContainer">
      <button onClick={fetchSoilData} >
        {"Get Soil Data"}
      </button>
      
      
      {soilData && (
        <div>
          <h3>Soil Information</h3>
          <p><strong>Primary Soil Type:</strong> {soilData}</p>
        </div>
      )}
    </div>
  );
};

const popupHtml = (info, soilType, coords) => `
  <b>Field</b><br />
  Center: ${info.center[0].toFixed(5)}, ${info.center[1].toFixed(5)}<br/>
  Area: ${info.acres.toFixed(2)} acres<br/>
  Perimeter: ${info.perimeterFt.toFixed(0)} ft<br/>
  Soil type: ${soilType ?? "<i>click Get Soil Data</i>"}<br/>
  <details>
    <summary>${coords.length - 1} corners</summary>
    ${coords.slice(0, -1).map(([lng, lat]) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`).join("<br/>")}
  </details>
`

const Map = ({soilType, setSoilType}) => {
  const mapInstanceRef = useRef(null);
  const layerRef = useRef(null); // popUp field
  const [fieldInfo, setFieldInfo] = useState(null)
  const [mapPolygon, setMapPolygon] = useState([[0,0]])

  useEffect(() => {
    if (!layerRef.current || !fieldInfo) return;
    layerRef.current.bindPopup(popupHtml(fieldInfo, soilType, mapPolygon)).openPopup();
  }, [fieldInfo, soilType, mapPolygon]);

    useEffect(() => {

    if (mapInstanceRef.current) return;
    mapInstanceRef.current = true;

    const map = L.map('map').setView([36.764061,-119.951692], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    var drawnItems = new L.featureGroup();
    map.addLayer(drawnItems);
    
    const drawControl = new L.Control.Draw({
      position: "topleft",
      edit: {
        featureGroup: drawnItems,
        remove: true
      },
      draw: {
        polygon: true,
        polyline: false,
        rectangle: false,
        circle: false,
        circlemarker: false,
        marker: false
      }
    })
    map.addControl(drawControl)

    // implement layers (?), need to keep track of coords
    map.on("draw:created", function(e){
      var type = e.layerType;
      var layer = e.layer;
      
      const coords = layer.toGeoJSON().geometry.coordinates[0];
      setMapPolygon(coords)

      console.log("Map polygon:")
      console.log(mapPolygon)

      drawnItems.clearLayers();
      drawnItems.addLayer(layer);
      layerRef.current = layer;
      setFieldInfo(getFieldInfo(layer));
      setSoilType(null);

    });

    map.on("draw:edited", function(e){
      var type = e.layerType;
      var layers = e.layers;
      
      layers.eachLayer(function(layer){
        setMapPolygon(layer.toGeoJSON().geometry.coordinates[0])
        setFieldInfo(getFieldInfo(layer))
        setSoilType(null)
        //console.log(layer)
      })

    })


    map.on("draw:deleted", function(e) {
      console.log("Shape deleted");
      setMapPolygon([[0, 0]]); // Reset to default
      layerRef.current = null;
      setFieldInfo(null);
      setSoilType(null);
    });
    
    return(() => {
        map.remove();
        mapInstanceRef.current = null;
    });
    }, []);

  return(
    <>

        <script 
          src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
          integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
          crossOrigin="">            
        </script>
        
        <div id="map"></div>

          {fieldInfo ? (
            <div className="fieldSummary">
              <h3>Field summary</h3>
              <p><strong>Area:</strong> {fieldInfo.acres.toFixed(2)} acres</p>
              <p><strong>Perimeter:</strong> {fieldInfo.perimeterFt.toFixed(0)} ft</p>
              <p><strong>Center:</strong> {fieldInfo.center[0].toFixed(5)}, {fieldInfo.center[1].toFixed(5)}</p>
              <details>
                <summary>{mapPolygon.length - 1} corners (lat,lng)</summary>
                {mapPolygon.slice(0, -1).map(([lng, lat], ind) => (
                  <div key={ind}>{lat.toFixed(5)}, {lng.toFixed(5)}</div>
                ))}
              </details>
            </div>
          ) : (
            <p>Draw your field on the map with the polygon tool</p>
          )}
        {console.log("Map func:")}
        {console.log(mapPolygon)}
        <SoilData mapPolygon={mapPolygon} soilData={soilType} setSoilData={setSoilType} />
    </>
  )
}


const Home = () => {


  // https://leaflet.github.io/Leaflet.draw/docs/leaflet-draw-latest.html
  // Drawing polygon implementation

  
  // Polygon testing
  const [drawnPolygon, setDrawnPolygon] = useState(null)

  // Shared between map and ROI calc (short for calculator)
  const [soilType, setSoilType] = useState(null)


  return (
    <>
      <div className="imgContainer">
        <img src={fresnoAg}/>
      
          <div className="imgCaption">
            <h1>California Water Institute</h1>
            <p>

              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin quis mattis nunc. Phasellus at placerat augue. Sed ornare tellus blandit, volutpat mi a, faucibus sem. Cras dictum nulla eu convallis vestibulum. Aliquam erat volutpat. Vestibulum eu laoreet augue.
            </p>
          </div>
      </div>
    
      {/*     Image of selected navBar item                 */}
      {/*     Image of selected navBar item end             */}

      {/*     Boxes explaining each item in the navBar      */}

      <div className = "infoContainer" id ='problem'>
        <h1>Problem</h1>
        <p>

          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin quis mattis nunc. Phasellus at placerat augue. Sed ornare tellus blandit, volutpat mi a, faucibus sem. Cras dictum nulla eu convallis vestibulum. Aliquam erat volutpat. Vestibulum eu laoreet augue. Mauris ullamcorper lorem nisl, eget accumsan justo sagittis volutpat. Vestibulum aliquet tellus urna, et vestibulum erat consequat vitae. Nullam non bibendum arcu. Sed facilisis auctor lacus id tincidunt. Sed molestie efficitur luctus. Nam placerat sollicitudin volutpat. Sed tellus ligula, sagittis vel condimentum sed, convallis ut sapien.

        </p>
      </div>

      <div className = "infoContainer" id ='solution'>
        <h1>Our approach</h1>
        <p>

          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin quis mattis nunc. Phasellus at placerat augue. Sed ornare tellus blandit, volutpat mi a, faucibus sem. Cras dictum nulla eu convallis vestibulum. Aliquam erat volutpat. Vestibulum eu laoreet augue. Mauris ullamcorper lorem nisl, eget accumsan justo sagittis volutpat. Vestibulum aliquet tellus urna, et vestibulum erat consequat vitae. Nullam non bibendum arcu. Sed facilisis auctor lacus id tincidunt. Sed molestie efficitur luctus. Nam placerat sollicitudin volutpat. Sed tellus ligula, sagittis vel condimentum sed, convallis ut sapien.

        </p>
      </div>

      <div className = "infoContainer">

        <h1>Map</h1>
        <Map soilType={soilType} setSoilType={setSoilType}/>

      </div>

      <div className = "infoContainer" id ='roi'>
        <CalcROI soilType={soilType}/>
      </div>


      <div className = "infoContainer" id ='who'>
        <h1>Who we are</h1>
        <p>

          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin quis mattis nunc. Phasellus at placerat augue. Sed ornare tellus blandit, volutpat mi a, faucibus sem. Cras dictum nulla eu convallis vestibulum. Aliquam erat volutpat. Vestibulum eu laoreet augue. Mauris ullamcorper lorem nisl, eget accumsan justo sagittis volutpat. Vestibulum aliquet tellus urna, et vestibulum erat consequat vitae. Nullam non bibendum arcu. Sed facilisis auctor lacus id tincidunt. Sed molestie efficitur luctus. Nam placerat sollicitudin volutpat. Sed tellus ligula, sagittis vel condimentum sed, convallis ut sapien.

        </p>
      </div>



      {/*     End of content boxes                          */}

    </>
  )
}

const PageFooter = () => {
  return (
    <>
         <div className="footContainer">
          <footer>
              <p>&copy; 2025 Nestor Garcia-Lujano</p>
          </footer>
         </div>
    </>
)
}

const CalcROI = ({soilType}) => {
  const [pondSizeAC, setPondSizeAC] = useState(0);
  const [length, setLength] = useState(0);
  const [width, setWidth] = useState(0);
  const [slopeInside, setSlopeIn] = useState(0);
  const [slopeOutside, setSlopeOut] = useState(0);
  const [leveeTop, setLeveeTop] = useState(0);
  const [slopeAcrossPond, setSlopeAcPond] = useState(0);
  const [freeboard, setFreeboard] = useState(0);
  const [waterDepth, setWaterDepth] = useState(0);

  const [outsideLength, setOutsideLength] = useState(0);

  const [leveeCenter, setLeveeCenter] = useState(0);
  const [leveeInside, setLeveeInside] = useState(0);
  const [leveeOutside, setLeveeOutside] = useState(0);

      useEffect(() => {
      const value = (length * 2 + width * 2) / 4;
      setOutsideLength(value || 0); // 0 if empty
      }, [length, width]);


      useEffect(() => {
      const value = (length + width) * 2 * (freeboard + waterDepth) * leveeTop / 27;
      setLeveeCenter(value || 0); // 0 if empty
      }, [freeboard, waterDepth, leveeTop, length, width]);
  
      useEffect(() => {
      const value = (freeboard + waterDepth) * slopeInside * (freeboard + waterDepth) * (length + width) * 2/2/27;
      setLeveeInside(value || 0); // 0 if empty
      }, [freeboard, waterDepth, slopeInside, length, width]);
  
      useEffect(() => {
      const value = (freeboard + waterDepth) * slopeOutside * (freeboard + waterDepth) * (length + width) * 2 / 2 / 27;
      setLeveeOutside(value || 0); // 0 if empty
      }, [freeboard, waterDepth, slopeOutside, length, width]);


  const [lessOutsideLevee, setLessOutsideLevee] = useState(0);
  const [lessTop, setLessTop] = useState(0);
  const [lessInsideLevee, setLessInsideLevee] = useState(0);
  const [plusWettedInsideLevee, setPlusWettedInsideLevee] = useState(0)
  
      useEffect(() => {
      const value = (freeboard + waterDepth) * slopeOutside * 2;
      setLessOutsideLevee(value || 0); // 0 if empty
        }, [freeboard, waterDepth, slopeOutside]);
  
      useEffect(() => {
      const value = leveeTop * 2;
      setLessTop(value || 0); // 0 if empty
      }, [leveeTop]);
  
      useEffect(() => {
      const value = (freeboard + waterDepth) * slopeInside * 2;
      setLessInsideLevee(value || 0); // 0 if empty
      }, [freeboard, waterDepth, slopeInside]);
  
      useEffect(() => {
      const value = waterDepth * slopeInside * 2;
      setPlusWettedInsideLevee(value || 0); // 0 if empty
      }, [waterDepth, slopeInside]);
  
      
  const [netInsideLength, setNetInsideLength] = useState(0)
  const [wettedArea, setWettedArea] = useState(0)

      useEffect(() => {
      const value = outsideLength - (lessOutsideLevee + lessTop + lessInsideLevee) + plusWettedInsideLevee;
      setNetInsideLength(value || 0); // 0 if empty
      }, [outsideLength, lessOutsideLevee, lessTop, lessInsideLevee, plusWettedInsideLevee]);
  
      useEffect(() => {
      const net = outsideLength - (lessOutsideLevee + lessTop + lessInsideLevee) + plusWettedInsideLevee;
      const value = net > 0 ? (net * net) / 9 : 0; // no wetted area if levees take up the whole pond
      setWettedArea(value || 0); // 0 if empty
      }, [outsideLength, lessOutsideLevee, lessTop, lessInsideLevee, plusWettedInsideLevee]);
      
    return (
  <>
    <div className="calcContainer">
      <h1>ROI Calculator</h1>

      <label>
        Pond(Acres): 
        <input
          type="text"
          inputMode="numeric"
          value={pondSizeAC}
          onChange={(e) => setPondSizeAC(parseFloat(e.target.value) || 0) } />
      </label>

      <label>
        Length(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={length} 
            onChange={(e) => setLength(parseFloat(e.target.value) || 0)}/>
      </label>

      <label>
      Width(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={width} 
            onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}/>
      </label>
      
      <label>
      Inside Slope: 
          <input 
            type="text"
            inputMode="numeric"
            value={slopeInside} 
            onChange={(e) => setSlopeIn(parseFloat(e.target.value) || 0)}/>
      </label>
      
      <label>
      Outside Slope: 
          <input 
            type="text"
            inputMode="numeric"
            value={slopeOutside} 
            onChange={(e) => setSlopeOut(parseFloat(e.target.value) || 0)}/>
      </label>

      <label>
      Top of levee(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={leveeTop} 
            onChange={(e) => setLeveeTop(parseFloat(e.target.value) || 0)}/>
      </label>
      
      <label>
      Slope across pond(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={slopeAcrossPond} 
            onChange={(e) => setSlopeAcPond(parseFloat(e.target.value) || 0)}/>
      </label>
      
      <label>
      Freeboard(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={freeboard} 
            onChange={(e) => setFreeboard(parseFloat(e.target.value) || 0)}/>
      </label>

      <label>
      Water depth(ft): 
          <input 
            type="text"
            inputMode="numeric"
            value={waterDepth} 
            onChange={(e) => setWaterDepth(parseFloat(e.target.value) || 0)}
          />
      </label>

      <label>
        Soil type:
        {soilType}
      </label>


      
    </div>

    <div className='calcResults'>
      <h1>Results</h1>

      <div>
        <p>Area: {pondSizeAC / 640} mi²</p>
      </div>

      <div>
        <p>Perimeter: {length * 2 + width * 2} ft</p>
      </div>

      <h2>Volume of earthwork</h2>
      <div>
        <p>Center of levee: {leveeCenter.toFixed(2)} yds³</p>
      </div>

      <div>
        <p>Inside levee: {leveeInside.toFixed(2)} yds³</p>
      </div>
      
      <div>
        <p>Outside levee: {leveeOutside.toFixed(2)} yds³</p>
      </div>
      
      <div>
        <p>Total: {(leveeCenter + leveeInside + leveeOutside).toFixed(2)} yds³</p>
      </div>

      <div>
        <p>Cost: ${((leveeCenter + leveeInside + leveeOutside) * 12).toFixed(2)}</p> 
      </div>
      <div>
        <h2>Wetted Area</h2>
        <div>
          <p>Outside length: {outsideLength} ft</p>
        </div>

        <div>
          <p>Less outside levee: {lessOutsideLevee} ft</p>
        </div>

        <div>
          <p>Less top: {lessTop} ft</p>
        </div>

        <div>
          <p>Less inside levee: {lessInsideLevee} ft</p>
        </div>

        <div>
          <p>Plus wetted inside levee: {plusWettedInsideLevee} ft</p>
        </div>

        <div>
          <p>Net inside length: {netInsideLength} ft</p>
        </div>

        <div>
          <p>Wetted area: { wettedArea.toFixed(3)} yds²</p>
        </div>

        <div>
          <p>{(wettedArea / 4840).toFixed(4)} Acres</p>
        </div>

        <div>
          <p>{pondSizeAC > 0 ? ((wettedArea / 4840) / pondSizeAC * 100).toFixed(2) : 0}% of gross Acres</p>
        </div>
      </div>
    </div>

  </>
  )
}


function App() {
  const [count, setCount] = useState(0)


  return (
    <>

      <div className="bodyContainer">
        {/*<div className="blurryBackground"> </div> fix this*/} 
        {/* <NavHome /> */}
        {/* <Home /> */}
        {/* <NavROI /> */}
        {/* <CalcROI /> */}
        <PageLogo />
        <HeaderNavBar />

        <Home />

        <PageFooter />

      </div>
    </>
  )
}

export default App
