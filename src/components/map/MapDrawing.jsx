
import {
    Marker,
    Polygon,
    Polyline,
    useMapEvents
} from "react-leaflet";
import L from "leaflet";

const vertexIcon = L.divIcon({
    className: "vertex-icon",
    iconSize: [14, 14],
    iconAnchor: [7, 7]
});

const firstVertexIcon = L.divIcon({
    className: "vertex-icon vertex-first",
    iconSize: [20, 20],
    iconAnchor: [10, 10]
});

function ClickHandler({ enabled, onAdd }) {
    useMapEvents({
        click(event) {
            if (enabled) {
                onAdd([event.latlng.lat, event.latlng.lng]);
            }
        }
    });

    return null;
}

export default function MapDrawing({
                                       points,
                                       closed,
                                       drawing,
                                       invalid,
                                       onAdd,
                                       onMove,
                                       onClose
                                   }) {
    const canClose = !closed && points.length >= 3;

    function handleVertexClick(index) {
        if (drawing && index === 0 && canClose) {
            onClose();
        }
    }

    return (
        <>
            <ClickHandler
                enabled={drawing && !closed}
                onAdd={onAdd}
            />

            {closed ? (
                <Polygon
                    positions={points}
                    pathOptions={{
                        color: invalid ? "#b42318" : "#286b45",
                        fillOpacity: 0.12
                    }}
                />
            ) : (
                <>
                    {points.length >= 2 && (
                        <Polyline
                            positions={points}
                            pathOptions={{ color: "#286b45" }}
                        />
                    )}

                    {points.length >= 3 && (
                        <Polyline
                            positions={[
                                points[points.length - 1],
                                points[0]
                            ]}
                            pathOptions={{
                                color: "#286b45",
                                dashArray: "6 8",
                                opacity: 0.6
                            }}
                        />
                    )}
                </>
            )}

            {points.map((point, index) => (
                <Marker
                    key={index}
                    position={point}
                    icon={
                        index === 0 && canClose
                            ? firstVertexIcon
                            : vertexIcon
                    }
                    draggable
                    eventHandlers={{
                        click: () => handleVertexClick(index),
                        dragend: event =>
                            onMove(index, event.target.getLatLng())
                    }}
                />
            ))}
        </>
    );
}
