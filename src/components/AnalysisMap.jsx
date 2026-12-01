
import { MapContainer, TileLayer } from "react-leaflet";

export default function AnalysisMap() {
    return (
        <section className="panel">
            <h2>Карта территории</h2>

            <div className="map-container">
                <MapContainer
                    center={[53.9, 27.5667]}
                    zoom={7}
                    scrollWheelZoom={true}
                    className="analysis-map"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                </MapContainer>
            </div>
        </section>
    );
}
